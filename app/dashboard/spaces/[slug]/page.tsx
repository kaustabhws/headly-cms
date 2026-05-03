import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { SpaceContentTable } from "@/components/spaces/space-content-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listEntryModelsForSpace } from "@/lib/models";
import {
  getProjectWorkspaceBySlugForOwner,
  listProjectEntriesForOwner,
} from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

const panelCopy: Record<string, { title: string; description: string }> = {
  scheduler: {
    title: "Scheduler",
    description:
      "Scheduling will be available in a future update. You can still publish or archive entries manually.",
  },
};

export default async function SpaceContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ panel?: string }>;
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
  const currentPanel = (await searchParams).panel;

  if (currentPanel === "assets") {
    redirect(`/dashboard/spaces/${slug}/assets`);
  }

  if (currentPanel === "settings") {
    redirect(`/dashboard/spaces/${slug}/settings`);
  }

  const panel = currentPanel ? panelCopy[currentPanel] : null;

  const [space, entries, models] = await Promise.all([
    getProjectWorkspaceBySlugForOwner(localUser.id, slug),
    listProjectEntriesForOwner(localUser.id, slug, 120),
    listEntryModelsForSpace(localUser.id, slug),
  ]);

  if (!space) {
    notFound();
  }

  return (
    <div className="space-y-6">
      {panel ? (
        <Card className="border-dashed bg-card/60">
          <CardHeader>
            <CardTitle>{panel.title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {panel.description}
          </CardContent>
        </Card>
      ) : null}

      <SpaceContentTable spaceSlug={space.slug} entries={entries} models={models} />
    </div>
  );
}
