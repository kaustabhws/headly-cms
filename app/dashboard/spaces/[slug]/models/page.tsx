import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { SpaceModelsTable } from "@/components/spaces/space-models-table";
import { getProjectWorkspaceBySlugForOwner } from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function SpaceModelsPage({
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
        <h2 className="text-3xl font-semibold tracking-tight">Content Models</h2>
        <p className="max-w-4xl text-sm text-muted-foreground md:text-base">
          Models define editable regions for your app. Create page, section, and
          structured data models, then populate them with entries.
        </p>
      </div>

      <SpaceModelsTable space={space} />
    </div>
  );
}
