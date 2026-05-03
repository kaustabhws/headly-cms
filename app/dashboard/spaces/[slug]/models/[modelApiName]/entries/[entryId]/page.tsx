import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { EntryEditorForm } from "@/components/spaces/entry-editor-form";
import { listAssetsForSpaceOwner } from "@/lib/assets";
import {
  getEntryByIdInSpaceForOwner,
  getEntryEditorModelForOwner,
} from "@/lib/models";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function EditEntryPage({
  params,
}: {
  params: Promise<{ slug: string; modelApiName: string; entryId: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    redirect("/onboarding");
  }

  const { slug, modelApiName, entryId } = await params;
  const entry = await getEntryByIdInSpaceForOwner(localUser.id, slug, entryId);
  if (!entry) {
    notFound();
  }

  const canonicalModelApiName = entry.contentType.apiName;
  if (canonicalModelApiName !== modelApiName) {
    redirect(
      `/dashboard/spaces/${slug}/models/${canonicalModelApiName}/entries/${entryId}`,
    );
  }

  const model = await getEntryEditorModelForOwner(
    localUser.id,
    slug,
    canonicalModelApiName,
  );
  if (!model) {
    notFound();
  }

  const assets = await listAssetsForSpaceOwner(localUser.id, slug);

  return (
    <EntryEditorForm
      spaceSlug={slug}
      model={model}
      entry={entry}
      initialAssets={assets.map((asset) => ({
        ...asset,
        createdAt: asset.createdAt.toISOString(),
        updatedAt: asset.updatedAt.toISOString(),
      }))}
    />
  );
}
