import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { AssetLibraryPanel } from "@/components/spaces/asset-library-panel";
import { listAssetsForSpaceOwner } from "@/lib/assets";
import { getProjectBySlugForOwner } from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function SpaceAssetsPage({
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
  const [space, assets] = await Promise.all([
    getProjectBySlugForOwner(localUser.id, slug),
    listAssetsForSpaceOwner(localUser.id, slug),
  ]);

  if (!space) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight">Asset Library</h2>
        <p className="max-w-4xl text-sm text-muted-foreground md:text-base">
          Upload and manage media files for this space.
        </p>
      </div>

      <AssetLibraryPanel
        spaceSlug={space.slug}
        initialAssets={assets.map((asset) => ({
          ...asset,
          createdAt: asset.createdAt.toISOString(),
          updatedAt: asset.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
