import Link from "next/link";
import { Database, FileText, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/time";
import type { ProjectWorkspace } from "@/lib/projects";

type Model = ProjectWorkspace["contentTypes"][number];

type ModelCardProps = {
  projectSlug: string;
  model: Model;
};

export function ModelCard({ projectSlug, model }: ModelCardProps) {
  const path = `/dashboard/spaces/${projectSlug}/models/${model.apiName}`;

  return (
    <Link
      href={path}
      className="block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full border-border/80 bg-card/90 py-0 transition-colors hover:bg-muted/30">
        <div aria-hidden className="h-1 w-full bg-primary/70" />
        <CardHeader className="px-4 pt-4">
          <CardTitle className="text-lg tracking-tight">{model.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 px-4 pb-4">
          <p className="truncate font-mono text-xs text-muted-foreground">
            {model.apiName}
          </p>
          {model.description ? (
            <p className="text-sm text-muted-foreground">{model.description}</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Badge variant={model.isSingleton ? "secondary" : "outline"}>
              <Layers className="size-3" />
              {model.isSingleton ? "Singleton" : "Collection"}
            </Badge>
            <Badge variant="outline">
              <Database className="size-3" />
              {model._count.fields} fields
            </Badge>
            <Badge variant="outline">
              <FileText className="size-3" />
              {model._count.entries} entries
            </Badge>
          </div>
        </CardContent>
        <CardFooter className="px-4 py-3 text-sm text-muted-foreground">
          Updated {formatRelativeTime(model.updatedAt)}
        </CardFooter>
      </Card>
    </Link>
  );
}
