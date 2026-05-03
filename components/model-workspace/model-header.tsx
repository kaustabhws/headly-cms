import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { ArrowLeft, Boxes, Database, Globe } from "lucide-react";
import { ModeToggle } from "@/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ModelWorkspace } from "@/lib/models";

type ModelHeaderProps = {
  model: ModelWorkspace;
  baseUrl: string;
};

export function ModelHeader({ model, baseUrl }: ModelHeaderProps) {
  const spacePath = `/dashboard/spaces/${model.project.slug}`;
  const modelPath = `${spacePath}/models/${model.apiName}`;
  const modelUrl = `${baseUrl}${modelPath}`;

  return (
    <header className="space-y-5 border-b pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={spacePath}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-4" />
          Back to space
        </Link>
        <div className="flex items-center gap-2">
          <ModeToggle />
          <UserButton />
        </div>
      </div>

      <div className="space-y-3">
        <Badge variant="secondary" className="w-fit gap-1.5">
          <Database className="size-3" />
          Model workspace
        </Badge>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            {model.name}
          </h1>
          <p className="text-sm text-muted-foreground md:text-base">
            Inside space <span className="font-medium">{model.project.name}</span>
          </p>
          {model.description ? (
            <p className="max-w-3xl text-sm text-muted-foreground md:text-base">
              {model.description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={model.isSingleton ? "secondary" : "outline"}>
            <Boxes className="size-3" />
            {model.isSingleton ? "Singleton model" : "Collection model"}
          </Badge>
          <Badge variant="outline" className="max-w-full truncate font-mono">
            {model.apiName}
          </Badge>
        </div>
        <p className="inline-flex max-w-full items-center gap-2 truncate text-xs text-muted-foreground md:text-sm">
          <Globe className="size-3.5 shrink-0" />
          {modelUrl}
        </p>
      </div>
    </header>
  );
}
