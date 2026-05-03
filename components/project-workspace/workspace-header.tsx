import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { ArrowLeft, Box, Globe } from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ProjectWorkspace } from "@/lib/projects";

type WorkspaceHeaderProps = {
  project: ProjectWorkspace;
  baseUrl: string;
};

export function WorkspaceHeader({ project, baseUrl }: WorkspaceHeaderProps) {
  const projectUrl = `${baseUrl}/dashboard/spaces/${project.slug}`;

  return (
    <header className="space-y-5 border-b pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-4" />
          Back to spaces
        </Link>
        <div className="flex items-center gap-2">
          <ModeToggle />
          <UserButton />
        </div>
      </div>

      <div className="space-y-3">
        <Badge variant="secondary" className="w-fit gap-1.5">
          <Box className="size-3" />
          Space workspace
        </Badge>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            {project.name}
          </h1>
          {project.description ? (
            <p className="max-w-3xl text-sm text-muted-foreground md:text-base">
              {project.description}
            </p>
          ) : null}
        </div>
        <p className="inline-flex items-center gap-2 text-xs text-muted-foreground md:text-sm">
          <Globe className="size-3.5" />
          {projectUrl}
        </p>
      </div>
    </header>
  );
}
