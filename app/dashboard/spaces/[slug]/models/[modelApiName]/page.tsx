import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { EntriesSection } from "@/components/model-workspace/entries-section";
import { FieldsSection } from "@/components/model-workspace/fields-section";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getEntryStatusBadgeClass } from "@/lib/entry-status";
import { cn } from "@/lib/utils";
import { getModelWorkspaceForOwner } from "@/lib/models";
import { formatRelativeTime } from "@/lib/time";
import { getLocalUserByClerkId } from "@/lib/users";

const tabs = ["options", "fields", "entries", "advanced", "history"] as const;
type Tab = (typeof tabs)[number];

function normalizeTab(input?: string): Tab {
  if (!input) {
    return "options";
  }

  if (tabs.includes(input as Tab)) {
    return input as Tab;
  }

  return "options";
}

export default async function SpaceModelWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; modelApiName: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (!localUser) {
    redirect("/onboarding");
  }

  const [{ slug, modelApiName }, { tab: tabQuery }] = await Promise.all([
    params,
    searchParams,
  ]);
  const tab = normalizeTab(tabQuery);

  const model = await getModelWorkspaceForOwner(localUser.id, slug, modelApiName);
  if (!model) {
    notFound();
  }

  const tabHref = (nextTab: Tab) =>
    `/dashboard/spaces/${slug}/models/${modelApiName}?tab=${nextTab}`;

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight">{model.name}</h2>
        <p className="text-sm text-muted-foreground md:text-base">
          Configure this model inside <span className="font-medium">{model.project.name}</span>.
        </p>
      </header>

      <div className="overflow-x-auto">
        <nav className="inline-flex gap-2 rounded-xl border border-border/80 bg-card/70 p-1">
          {tabs.map((tabItem) => (
            <Link
              key={tabItem}
              href={tabHref(tabItem)}
              className={cn(
                "rounded-lg px-3 py-2 text-sm capitalize transition-colors",
                tab === tabItem
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              {tabItem}
            </Link>
          ))}
        </nav>
      </div>

      {tab === "options" ? (
        <Card className="bg-card/80">
          <CardHeader>
            <CardTitle>Model Options</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <p className="text-sm font-medium">Display name</p>
              <div className="rounded-lg border border-border/80 bg-background/60 px-3 py-2 text-sm">
                {model.name}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Description</p>
              <div className="rounded-lg border border-border/80 bg-background/60 px-3 py-2 text-sm text-muted-foreground">
                {model.description || "No description yet."}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Unique identifier</p>
              <div className="rounded-lg border border-border/80 bg-background/60 px-3 py-2 font-mono text-sm">
                {model.apiName}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Preview URL</p>
              <div className="rounded-lg border border-dashed border-border/80 bg-background/60 px-3 py-2 text-sm text-muted-foreground">
                Add a route in your frontend that consumes this model&apos;s content.
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {tab === "fields" ? <FieldsSection model={model} /> : null}
      {tab === "entries" ? <EntriesSection model={model} /> : null}

      {tab === "advanced" ? (
        <Card className="bg-card/80">
          <CardHeader>
            <CardTitle>Advanced Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="rounded-lg border border-border/70 bg-background/60 px-3 py-2">
              Mode:{" "}
              <span className="font-medium">
                {model.isSingleton ? "Singleton (one entry max)" : "Collection"}
              </span>
            </div>
            <div className="rounded-lg border border-border/70 bg-background/60 px-3 py-2">
              API path:{" "}
              <span className="font-mono">
                /api/spaces/{model.project.slug}/models/{model.apiName}
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {tab === "history" ? (
        <Card className="bg-card/80">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {model.entries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No entry activity yet. Create an entry to begin tracking updates.
              </p>
            ) : (
              model.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-sm"
                >
                  <p className="font-medium">
                    {entry.slug?.trim() ? entry.slug : "Untitled entry"}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="outline" className={getEntryStatusBadgeClass(entry.status)}>
                      {entry.status}
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      Updated {formatRelativeTime(entry.updatedAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
