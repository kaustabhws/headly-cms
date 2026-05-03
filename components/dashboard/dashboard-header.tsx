import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { LayoutGrid } from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

type DashboardHeaderProps = {
  displayName: string;
  projectCount: number;
};

export function DashboardHeader({
  displayName,
  projectCount,
}: DashboardHeaderProps) {
  return (
    <header className="flex flex-col gap-5 border-b pb-6 md:flex-row md:items-start md:justify-between">
      <div className="space-y-3">
        <Badge variant="secondary" className="w-fit gap-1.5">
          <LayoutGrid className="size-3" />
          Applications
        </Badge>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Spaces
          </h1>
          <p className="text-sm text-muted-foreground md:text-base">
            {displayName}, manage all CMS workspaces in one place.
          </p>
        </div>
        <p className="text-xs text-muted-foreground md:text-sm">
          {projectCount} {projectCount === 1 ? "space" : "spaces"}
        </p>
      </div>

      <div className="flex items-center gap-2 self-start">
        <Link
          href="/"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Home
        </Link>
        <ModeToggle />
        <UserButton />
      </div>
    </header>
  );
}
