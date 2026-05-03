"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { CreateSpaceDialog } from "@/components/dashboard/create-space-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { DashboardProject } from "@/lib/projects";
import { formatRelativeTime } from "@/lib/time";

type SpacesTableProps = {
  spaces: DashboardProject[];
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export function SpacesTable({ spaces }: SpacesTableProps) {
  const [query, setQuery] = useState("");

  const filteredSpaces = useMemo(() => {
    const term = normalize(query);
    if (term.length === 0) {
      return spaces;
    }

    return spaces.filter((space) => {
      const inName = normalize(space.name).includes(term);
      const inDescription = normalize(space.description ?? "").includes(term);
      const inSlug = normalize(space.slug).includes(term);
      return inName || inDescription || inSlug;
    });
  }, [query, spaces]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search spaces by name"
            className="h-11 rounded-xl bg-card pl-9"
          />
        </div>
        <CreateSpaceDialog className="self-start rounded-xl md:self-auto" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/80">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted/20 text-left text-muted-foreground">
            <tr>
              <th className="px-5 py-4 font-medium">Name</th>
              <th className="hidden px-4 py-4 font-medium md:table-cell">Type</th>
              <th className="hidden px-4 py-4 font-medium md:table-cell">Users</th>
              <th className="px-4 py-4 font-medium">Models</th>
              <th className="hidden px-4 py-4 font-medium lg:table-cell">Entries</th>
              <th className="hidden px-4 py-4 font-medium lg:table-cell">Updated</th>
            </tr>
          </thead>
          <tbody>
            {filteredSpaces.map((space) => (
              <tr
                key={space.id}
                className={cn(
                  "border-t border-border/70 transition-colors",
                  "hover:bg-muted/20",
                )}
              >
                <td className="px-5 py-4">
                  <Link
                    href={`/dashboard/spaces/${space.slug}`}
                    className="inline-flex flex-col gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span className="text-base font-medium text-foreground">
                      {space.name}
                    </span>
                    {space.description ? (
                      <span className="max-w-xl truncate text-xs text-muted-foreground">
                        {space.description}
                      </span>
                    ) : null}
                  </Link>
                </td>
                <td className="hidden px-4 py-4 text-muted-foreground md:table-cell">
                  Hybrid
                </td>
                <td className="hidden px-4 py-4 text-muted-foreground md:table-cell">
                  1
                </td>
                <td className="px-4 py-4">{space._count.contentTypes}</td>
                <td className="hidden px-4 py-4 lg:table-cell">
                  {space._count.entries}
                </td>
                <td className="hidden px-4 py-4 text-muted-foreground lg:table-cell">
                  {formatRelativeTime(space.updatedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredSpaces.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            No spaces match this search.
          </div>
        ) : null}
      </div>
    </section>
  );
}
