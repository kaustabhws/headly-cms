"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import type { LucideIcon } from "lucide-react";
import {
  CalendarClock,
  Database,
  House,
  Images,
  Layers3,
  Menu,
  PlugZap,
  Settings,
} from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type SpaceShellProps = {
  displayName: string;
  space: {
    slug: string;
    name: string;
  };
  children: React.ReactNode;
};

type SidebarItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

function isActiveLink(pathname: string, panel: string | null, href: string) {
  const [targetPath, queryString = ""] = href.split("?");
  const targetParams = new URLSearchParams(queryString);
  const targetPanel = targetParams.get("panel");

  if (targetPanel) {
    return pathname === targetPath && panel === targetPanel;
  }

  if (
    targetPath.endsWith("/models") ||
    targetPath.endsWith("/connect") ||
    targetPath.endsWith("/assets") ||
    targetPath.endsWith("/settings")
  ) {
    return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
  }

  // Content should be active only on the base space route (without panel query).
  const isBaseSpacePath = /^\/dashboard\/spaces\/[^/]+$/.test(targetPath);
  if (isBaseSpacePath) {
    return pathname === targetPath && panel === null;
  }

  return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
}

function getSectionTitle(pathname: string) {
  if (pathname.includes("/connect")) {
    return "Connect API";
  }

  if (pathname.includes("/assets")) {
    return "Asset Library";
  }

  if (pathname.includes("/settings")) {
    return "Space Settings";
  }

  if (pathname.includes("/models/")) {
    return "Model Builder";
  }

  if (pathname.endsWith("/models")) {
    return "Content Models";
  }

  return "Content";
}

export function SpaceShell({ displayName, space, children }: SpaceShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activePanel = searchParams.get("panel");
  const sectionTitle = getSectionTitle(pathname);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const sidebarItems: SidebarItem[] = [
    {
      label: "Content",
      href: `/dashboard/spaces/${space.slug}`,
      icon: Layers3,
    },
    {
      label: "Content Models",
      href: `/dashboard/spaces/${space.slug}/models`,
      icon: Database,
    },
    {
      label: "Connect API",
      href: `/dashboard/spaces/${space.slug}/connect`,
      icon: PlugZap,
    },
    {
      label: "Asset Library",
      href: `/dashboard/spaces/${space.slug}/assets`,
      icon: Images,
    },
    {
      label: "Scheduler",
      href: `/dashboard/spaces/${space.slug}?panel=scheduler`,
      icon: CalendarClock,
    },
    {
      label: "Settings",
      href: `/dashboard/spaces/${space.slug}/settings`,
      icon: Settings,
    },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-30 bg-background"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-44 -top-48 -z-20 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-48 top-20 -z-20 h-[34rem] w-[34rem] rounded-full bg-blue-500/10 blur-3xl"
      />

      <div className="relative z-10 flex min-h-screen">
        <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
          <SheetContent
            side="left"
            className="w-[84vw] max-w-80 border-r border-border/70 bg-card/95 p-4 backdrop-blur lg:hidden"
          >
            <SheetTitle className="sr-only">Space navigation</SheetTitle>

            <div className="mb-6 rounded-xl mt-4 border border-border/80 bg-background/80 p-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Space
              </p>
              <p className="truncate text-lg font-semibold">{space.name}</p>
            </div>

            <nav className="space-y-1">
              {sidebarItems.map((item) => {
                const active = isActiveLink(pathname, activePanel, item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setIsMobileSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto space-y-2 border-t border-border/70 pt-4">
              <Link
                href="/dashboard"
                onClick={() => setIsMobileSidebarOpen(false)}
                className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
              >
                <House className="size-4" />
                All Spaces
              </Link>
            </div>
          </SheetContent>
        </Sheet>

        <aside className="hidden w-72 shrink-0 border-r border-border/70 bg-card/70 backdrop-blur lg:flex">
          <div className="flex w-full flex-col p-4">
            <div className="mb-6 rounded-xl border border-border/80 bg-background/80 p-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Space
              </p>
              <p className="truncate text-lg font-semibold">{space.name}</p>
            </div>

            <nav className="space-y-1">
              {sidebarItems.map((item) => {
                const active = isActiveLink(pathname, activePanel, item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto space-y-2 border-t border-border/70 pt-4">
              <Link
                href="/dashboard"
                className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
              >
                <House className="size-4" />
                All Spaces
              </Link>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-border/70 bg-background/70 px-4 py-4 backdrop-blur sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  aria-label="Open navigation"
                  className="mt-0.5 inline-flex size-9 items-center justify-center rounded-md border border-border/70 text-muted-foreground hover:bg-muted/50 hover:text-foreground lg:hidden"
                  onClick={() => setIsMobileSidebarOpen(true)}
                >
                  <Menu className="size-4" />
                </button>

                <div>
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    {displayName} / {space.name}
                  </p>
                  <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                    {sectionTitle}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "hidden sm:inline-flex",
                  )}
                >
                  All Spaces
                </Link>
                <ModeToggle />
                <UserButton />
              </div>
            </div>

          </header>

          <div className="flex-1 px-4 py-6 sm:px-6 md:py-8">{children}</div>
        </div>
      </div>
    </main>
  );
}
