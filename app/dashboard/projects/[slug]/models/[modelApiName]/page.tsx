import { redirect } from "next/navigation";

export default async function LegacyProjectModelPage({
  params,
}: {
  params: Promise<{ slug: string; modelApiName: string }>;
}) {
  const { slug, modelApiName } = await params;
  redirect(`/dashboard/spaces/${slug}/models/${modelApiName}`);
}
