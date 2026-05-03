import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SpaceConnectPanel } from "@/components/spaces/space-connect-panel";
import { prisma } from "@/lib/prisma";
import { getProjectWorkspaceBySlugForOwner } from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

function inferOrigin(host: string, forwardedProto: string | null) {
  if (forwardedProto === "http" || forwardedProto === "https") {
    return `${forwardedProto}://${host}`;
  }

  if (
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("0.0.0.0")
  ) {
    return `http://${host}`;
  }

  return `https://${host}`;
}

export default async function SpaceConnectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    redirect("/onboarding");
  }

  const { slug } = await params;

  const [space, spaceWithKeys, requestHeaders] = await Promise.all([
    getProjectWorkspaceBySlugForOwner(localUser.id, slug),
    prisma.project.findFirst({
      where: {
        ownerId: localUser.id,
        slug,
        status: "ACTIVE",
      },
      select: {
        id: true,
        apiKeys: {
          orderBy: [{ createdAt: "desc" }],
          select: {
            id: true,
            name: true,
            keyHash: true,
            createdAt: true,
            updatedAt: true,
            lastUsedAt: true,
          },
        },
      },
    }),
    headers(),
  ]);

  if (!space || !spaceWithKeys) {
    notFound();
  }

  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const forwardedProto = requestHeaders.get("x-forwarded-proto");
  const baseUrl = inferOrigin(host, forwardedProto);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight">Connect API</h2>
        <p className="max-w-4xl text-sm text-muted-foreground md:text-base">
          Generate API keys and consume this space from your personal project using
          REST endpoints.
        </p>
      </div>

      <SpaceConnectPanel
        spaceSlug={space.slug}
        baseUrl={baseUrl}
        models={space.contentTypes.map((model) => ({
          id: model.id,
          name: model.name,
          apiName: model.apiName,
          description: model.description,
          isSingleton: model.isSingleton,
        }))}
        initialKeys={spaceWithKeys.apiKeys.map((key) => ({
          id: key.id,
          name: key.name,
          fingerprint: key.keyHash.slice(0, 12),
          createdAt: key.createdAt.toISOString(),
          updatedAt: key.updatedAt.toISOString(),
          lastUsedAt: key.lastUsedAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
}
