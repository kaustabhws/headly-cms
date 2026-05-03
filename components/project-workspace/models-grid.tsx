import { Database } from "lucide-react";
import { CreateModelDialog } from "@/components/project-workspace/create-model-dialog";
import { ModelCard } from "@/components/project-workspace/model-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProjectWorkspace } from "@/lib/projects";

type ModelsGridProps = {
  project: ProjectWorkspace;
};

export function ModelsGrid({ project }: ModelsGridProps) {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Models</h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Define your content structure per space.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <CreateModelDialog spaceSlug={project.slug} />
        {project.contentTypes.map((model) => (
          <ModelCard key={model.id} projectSlug={project.slug} model={model} />
        ))}
      </div>

      {project.contentTypes.length === 0 ? (
        <Card className="border-dashed bg-card/60">
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2 text-base">
              <Database className="size-4" />
              No models yet
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Create your first model to start defining fields and storing content
            entries for this space.
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}
