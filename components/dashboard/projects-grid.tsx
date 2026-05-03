import { FolderPlus } from "lucide-react";
import { CreateProjectDialog } from "@/components/dashboard/create-project-dialog";
import { ProjectCard } from "@/components/dashboard/project-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardProject } from "@/lib/projects";

type ProjectsGridProps = {
  projects: DashboardProject[];
  baseUrl: string;
};

export function ProjectsGrid({ projects, baseUrl }: ProjectsGridProps) {
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        <CreateProjectDialog />
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} baseUrl={baseUrl} />
        ))}
      </div>

      {projects.length === 0 ? (
        <Card className="border-dashed bg-card/60">
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2 text-base">
              <FolderPlus className="size-4" />
              No projects yet
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Create your first space to start defining models, entries, and
            API output for your websites.
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}
