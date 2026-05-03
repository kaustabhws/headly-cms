import type { EntryStatus } from "@prisma/client";

export function getEntryStatusBadgeClass(status: EntryStatus) {
  if (status === "PUBLISHED") {
    return "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  }

  if (status === "UNPUBLISHED") {
    return "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300";
  }

  if (status === "DRAFT") {
    return "border-slate-500/35 bg-slate-500/15 text-slate-700 dark:text-slate-300";
  }

  return "border-zinc-500/35 bg-zinc-500/15 text-zinc-700 dark:text-zinc-300";
}
