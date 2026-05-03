"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { getEntryStatusBadgeClass } from "@/lib/entry-status";
import { cn } from "@/lib/utils";
import type { SpaceEntryModel } from "@/lib/models";
import type { ProjectEntryRow } from "@/lib/projects";
import { formatRelativeTime } from "@/lib/time";

type SpaceContentTableProps = {
  spaceSlug: string;
  entries: ProjectEntryRow[];
  models: SpaceEntryModel[];
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export function SpaceContentTable({
  spaceSlug,
  entries,
  models,
}: SpaceContentTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [entryQuery, setEntryQuery] = useState("");
  const [modelQuery, setModelQuery] = useState("");
  const selectedModelApiName = searchParams.get("model") ?? "";

  const handleModelSelect = (modelApiName: string) => {
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("model", modelApiName);
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  const activeModelApiName = useMemo(() => {
    if (models.some((model) => model.apiName === selectedModelApiName)) {
      return selectedModelApiName;
    }

    return models[0]?.apiName ?? "";
  }, [models, selectedModelApiName]);

  const visibleModels = useMemo(() => {
    const term = normalize(modelQuery);
    if (!term) {
      return models;
    }

    return models.filter((model) => {
      const inName = normalize(model.name).includes(term);
      const inApiName = normalize(model.apiName).includes(term);
      const inDescription = normalize(model.description ?? "").includes(term);
      return inName || inApiName || inDescription;
    });
  }, [modelQuery, models]);

  const selectedModel = useMemo(
    () => models.find((model) => model.apiName === activeModelApiName) ?? null,
    [activeModelApiName, models],
  );

  const filteredEntries = useMemo(() => {
    if (!activeModelApiName) {
      return [];
    }

    const term = normalize(entryQuery);
    return entries.filter((entry) => {
      if (entry.contentType.apiName !== activeModelApiName) {
        return false;
      }

      if (term.length === 0) {
        return true;
      }

      const slugText = normalize(entry.slug ?? "");
      const status = normalize(entry.status);
      return slugText.includes(term) || status.includes(term);
    });
  }, [activeModelApiName, entries, entryQuery]);

  return (
    <section className="grid gap-4 xl:grid-cols-[22rem_1fr]">
      <aside className="rounded-2xl border border-border/80 bg-card/80 p-4">
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={modelQuery}
              onChange={(event) => setModelQuery(event.target.value)}
              placeholder="Search models..."
              className="h-11 rounded-xl bg-background pl-9"
            />
          </div>

          <div className="space-y-1">
            {visibleModels.map((model) => {
              const active = model.apiName === activeModelApiName;
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => handleModelSelect(model.apiName)}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                    active
                      ? "border-primary bg-primary/12"
                      : "border-transparent hover:border-border/70 hover:bg-muted/40",
                  )}
                >
                  <p className="truncate text-sm font-medium">{model.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {model.description || model.apiName}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Badge variant={model.isSingleton ? "secondary" : "outline"}>
                      {model.isSingleton ? "Page" : "Data"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {model._count.entries} {model._count.entries === 1 ? "entry" : "entries"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {visibleModels.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/70 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              No models match this search.
            </p>
          ) : null}
        </div>
      </aside>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full max-w-lg">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={entryQuery}
              onChange={(event) => setEntryQuery(event.target.value)}
              placeholder={`Search (${selectedModel?.apiName ?? "model"})...`}
              className="h-11 rounded-xl bg-card pl-9"
            />
          </div>

          <div className="flex gap-2">
            {models.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger className={buttonVariants({ size: "lg" })}>
                  New Entry
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Choose model</DropdownMenuLabel>
                    {models.map((model) => (
                      <DropdownMenuItem
                        key={model.id}
                        onClick={() =>
                          router.push(
                            `/dashboard/spaces/${spaceSlug}/models/${model.apiName}/entries/new`,
                          )
                        }
                      >
                        {model.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80">
          {selectedModel ? (
            <table className="w-full border-collapse text-sm">
              <thead className="bg-muted/20 text-left text-muted-foreground">
                <tr>
                  <th className="px-5 py-4 font-medium">Name</th>
                  <th className="px-4 py-4 font-medium">Model</th>
                  <th className="hidden px-4 py-4 font-medium md:table-cell">Updated</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => {
                  const entryPath = `/dashboard/spaces/${spaceSlug}/models/${entry.contentType.apiName}/entries/${entry.id}`;
                  return (
                    <tr
                      key={entry.id}
                      tabIndex={0}
                      role="link"
                      aria-label={`Open entry ${entry.slug?.trim() || "Untitled entry"}`}
                      onClick={() => router.push(entryPath)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          router.push(entryPath);
                        }
                      }}
                      className="cursor-pointer border-t border-border/70 transition-colors hover:bg-muted/20 focus:bg-muted/25 focus:outline-none"
                    >
                      <td className="px-5 py-4 font-medium">
                        {entry.slug?.trim() ? entry.slug : "Untitled entry"}
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {entry.contentType.name}
                      </td>
                      <td className="hidden px-4 py-4 text-muted-foreground md:table-cell">
                        {formatRelativeTime(entry.updatedAt)}
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant="outline" className={getEntryStatusBadgeClass(entry.status)}>
                          {entry.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="px-5 py-12 text-center text-sm text-muted-foreground">
              Select a model from the left to view entries.
            </div>
          )}

          {selectedModel && filteredEntries.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-muted-foreground">
              No entries found for <span className="font-medium">{selectedModel.name}</span>.
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
