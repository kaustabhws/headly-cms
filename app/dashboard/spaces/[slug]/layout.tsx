import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { SpaceShell } from "@/components/spaces/space-shell";
import { getProjectBySlugForOwner } from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function SpaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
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
  const space = await getProjectBySlugForOwner(localUser.id, slug);
  if (!space) {
    notFound();
  }

  return (
    <SpaceShell
      displayName={localUser.displayName}
      space={{ slug: space.slug, name: space.name }}
    >
      {children}
    </SpaceShell>
  );
}
