import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { SpaceSettingsPanel } from "@/components/spaces/space-settings-panel";
import { getProjectWorkspaceBySlugForOwner } from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function SpaceSettingsPage({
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
  const space = await getProjectWorkspaceBySlugForOwner(localUser.id, slug);
  if (!space) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight">Space Settings</h2>
        <p className="max-w-4xl text-sm text-muted-foreground md:text-base">
          Manage this space configuration and destructive operations.
        </p>
      </div>

      <SpaceSettingsPanel
        space={{
          id: space.id,
          slug: space.slug,
          name: space.name,
          description: space.description ?? null,
          hasProductionEnvironment: space.hasProductionEnvironment,
          modelCount: space.contentTypes.length,
          entryCount: space.contentTypes.reduce(
            (count, model) => count + model._count.entries,
            0,
          ),
        }}
      />
    </div>
  );
}
