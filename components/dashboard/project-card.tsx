import Link from "next/link";
import { AlertTriangle, Boxes, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardProject } from "@/lib/projects";
import { formatRelativeTime } from "@/lib/time";

type ProjectCardProps = {
  project: DashboardProject;
  baseUrl: string;
};

export function ProjectCard({ project, baseUrl }: ProjectCardProps) {
  const projectPath = `/dashboard/spaces/${project.slug}`;
  const displayUrl = `${baseUrl}${projectPath}`;

  return (
    <Link
      href={projectPath}
      className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full overflow-hidden border-border/80 bg-card/90 py-0 transition-colors hover:bg-muted/30">
        <div aria-hidden className="h-1 w-full bg-primary/80" />

        <CardHeader className="space-y-0 px-4 pt-4">
          <CardDescription className="truncate font-mono text-xs">
            {displayUrl}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex min-h-44 flex-1 flex-col justify-end gap-3 px-4 pb-4 pt-12">
          <div className="space-y-2">
            <CardTitle className="text-xl tracking-tight">{project.name}</CardTitle>
            {project.description ? (
              <p className="max-h-10 overflow-hidden text-sm text-muted-foreground">
                {project.description}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant={project.hasProductionEnvironment ? "secondary" : "outline"}>
              <AlertTriangle className="size-3" />
              {project.hasProductionEnvironment
                ? "Production environment"
                : "No production environment"}
            </Badge>
            <Badge variant="outline">
              <Boxes className="size-3" />
              {project._count.contentTypes} models
            </Badge>
            <Badge variant="outline">
              <FileText className="size-3" />
              {project._count.entries} entries
            </Badge>
          </div>
        </CardContent>

        <CardFooter className="px-4 py-3 text-sm text-muted-foreground">
          Updated {formatRelativeTime(project.updatedAt)}
        </CardFooter>
      </Card>
    </Link>
  );
}
