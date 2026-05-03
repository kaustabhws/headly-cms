import Link from "next/link";
import { FileText } from "lucide-react";
import { CreateEntryDialog } from "@/components/model-workspace/create-entry-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getEntryStatusBadgeClass } from "@/lib/entry-status";
import { formatRelativeTime } from "@/lib/time";
import type { ModelWorkspace } from "@/lib/models";

type EntriesSectionProps = {
  model: ModelWorkspace;
};

function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (Array.isArray(value)) {
    return value.map((item) => formatValue(item)).join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

export function EntriesSection({ model }: EntriesSectionProps) {
  const singletonLimitReached = model.isSingleton && model.entries.length > 0;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Entries</h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Add content records that follow this model&apos;s field definitions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <CreateEntryDialog
          spaceSlug={model.project.slug}
          modelApiName={model.apiName}
          disabled={singletonLimitReached}
          disabledReason={
            singletonLimitReached
              ? "This singleton model already has one entry."
              : undefined
          }
        />

        {model.entries.map((entry) => {
          const payload =
            typeof entry.data === "object" && entry.data !== null && !Array.isArray(entry.data)
              ? (entry.data as Record<string, unknown>)
              : {};

          return (
            <Link
              key={entry.id}
              href={`/dashboard/spaces/${model.project.slug}/models/${model.apiName}/entries/${entry.id}`}
              className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Card className="h-full border-border/80 bg-card/90 py-0 transition-colors hover:bg-muted/20">
                <CardHeader className="px-4 pt-4">
                  <CardTitle className="flex items-center justify-between gap-2 text-base">
                    <span className="truncate">
                      {entry.slug ? entry.slug : "Untitled entry"}
                    </span>
                    <Badge variant="outline" className={getEntryStatusBadgeClass(entry.status)}>
                      {entry.status}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 px-4 pb-4">
                  <div className="space-y-2">
                    {model.fields.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No fields defined.</p>
                    ) : (
                      model.fields.slice(0, 4).map((field) => {
                        const value = payload[field.apiName];
                        return (
                          <div
                            key={`${entry.id}-${field.id}`}
                            className="rounded-lg border border-border/70 px-2.5 py-2"
                          >
                            <p className="text-xs text-muted-foreground">{field.name}</p>
                            <p className="truncate text-sm">
                              {value === undefined ? "-" : formatValue(value)}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Updated {formatRelativeTime(entry.updatedAt)}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {model.entries.length === 0 ? (
        <Card className="border-dashed bg-card/60">
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2 text-base">
              <FileText className="size-4" />
              No entries yet
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Create your first entry to populate data for this model.
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}
