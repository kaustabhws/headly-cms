import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { SpacesTable } from "@/components/dashboard/spaces-table";
import { ModeToggle } from "@/components/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { listProjectsForOwner } from "@/lib/projects";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    redirect("/onboarding");
  }

  const spaces = await listProjectsForOwner(localUser.id);
  const possessiveName = localUser.displayName.endsWith("s")
    ? `${localUser.displayName}'`
    : `${localUser.displayName}'s`;

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-30 bg-background"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 -top-48 -z-20 h-[32rem] w-[32rem] rounded-full bg-cyan-500/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 top-24 -z-20 h-[34rem] w-[34rem] rounded-full bg-blue-500/10 blur-3xl"
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 md:py-10">
        <header className="space-y-4 border-b border-border/70 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
              {possessiveName} spaces
            </h1>
            <div className="flex items-center gap-2">
              <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Home
              </Link>
              <ModeToggle />
              <UserButton />
            </div>
          </div>

          <p className="max-w-3xl text-sm text-muted-foreground md:text-base">
            A space is a dedicated content silo for a site, store, app, or client.
            Create multiple spaces and keep each model architecture isolated.
          </p>
          <p className="text-xs text-muted-foreground md:text-sm">
            {spaces.length} {spaces.length === 1 ? "space" : "spaces"}
          </p>
        </header>

        <SpacesTable spaces={spaces} />
      </div>
    </main>
  );
}
