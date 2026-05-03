import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { EntryEditorForm } from "@/components/spaces/entry-editor-form";
import { listAssetsForSpaceOwner } from "@/lib/assets";
import { getEntryEditorModelForOwner } from "@/lib/models";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function NewEntryPage({
  params,
}: {
  params: Promise<{ slug: string; modelApiName: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    redirect("/onboarding");
  }

  const { slug, modelApiName } = await params;
  const [model, assets] = await Promise.all([
    getEntryEditorModelForOwner(localUser.id, slug, modelApiName),
    listAssetsForSpaceOwner(localUser.id, slug),
  ]);
  if (!model) {
    notFound();
  }

  return (
    <EntryEditorForm
      spaceSlug={slug}
      model={model}
      initialAssets={assets.map((asset) => ({
        ...asset,
        createdAt: asset.createdAt.toISOString(),
        updatedAt: asset.updatedAt.toISOString(),
      }))}
    />
  );
}
