"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CreateModelDialog } from "@/components/project-workspace/create-model-dialog";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { ProjectWorkspace } from "@/lib/projects";
import { formatRelativeTime } from "@/lib/time";

type SpaceModelsTableProps = {
  space: ProjectWorkspace;
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export function SpaceModelsTable({ space }: SpaceModelsTableProps) {
  const [query, setQuery] = useState("");

  const filteredModels = useMemo(() => {
    const term = normalize(query);
    if (term.length === 0) {
      return space.contentTypes;
    }

    return space.contentTypes.filter((model) => {
      const inName = normalize(model.name).includes(term);
      const inApiName = normalize(model.apiName).includes(term);
      const inDescription = normalize(model.description ?? "").includes(term);
      return inName || inApiName || inDescription;
    });
  }, [query, space.contentTypes]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search models"
            className="h-11 rounded-xl bg-card pl-9"
          />
        </div>
        <CreateModelDialog spaceSlug={space.slug} compact />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted/20 text-left text-muted-foreground">
            <tr>
              <th className="px-5 py-4 font-medium">Name</th>
              <th className="px-4 py-4 font-medium">Unique identifier</th>
              <th className="hidden px-4 py-4 font-medium md:table-cell">Type</th>
              <th className="hidden px-4 py-4 font-medium lg:table-cell">Fields</th>
              <th className="hidden px-4 py-4 font-medium lg:table-cell">Entries</th>
              <th className="hidden px-4 py-4 font-medium lg:table-cell">Updated</th>
            </tr>
          </thead>
          <tbody>
            {filteredModels.map((model) => (
              <tr
                key={model.id}
                className="border-t border-border/70 transition-colors hover:bg-muted/20"
              >
                <td className="px-5 py-4">
                  <Link
                    href={`/dashboard/spaces/${space.slug}/models/${model.apiName}`}
                    className="font-medium hover:underline"
                  >
                    {model.name}
                  </Link>
                </td>
                <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                  {model.apiName}
                </td>
                <td className="hidden px-4 py-4 md:table-cell">
                  <Badge variant={model.isSingleton ? "secondary" : "outline"}>
                    {model.isSingleton ? "Page" : "Data"}
                  </Badge>
                </td>
                <td className="hidden px-4 py-4 lg:table-cell">{model._count.fields}</td>
                <td className="hidden px-4 py-4 lg:table-cell">{model._count.entries}</td>
                <td className="hidden px-4 py-4 text-muted-foreground lg:table-cell">
                  {formatRelativeTime(model.updatedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredModels.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            No models found for this search.
          </div>
        ) : null}
      </div>
    </section>
  );
}
