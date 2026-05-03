import Link from "next/link";
import { Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type CreateEntryDialogProps = {
  spaceSlug: string;
  modelApiName: string;
  disabled?: boolean;
  disabledReason?: string;
};

export function CreateEntryDialog({
  spaceSlug,
  modelApiName,
  disabled = false,
  disabledReason,
}: CreateEntryDialogProps) {
  if (disabled) {
    return (
      <div title={disabledReason}>
        <Card className="h-full min-h-36 border-dashed bg-card/50 py-0 opacity-60">
          <CardContent className="flex min-h-36 items-center justify-center px-6 py-6">
            <p className="inline-flex items-center gap-2 text-base font-medium">
              <Plus className="size-4" />
              Add entry
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <Link
      href={`/dashboard/spaces/${spaceSlug}/models/${modelApiName}/entries/new`}
      className="h-full w-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full min-h-36 border-dashed bg-card/60 py-0 transition-colors hover:bg-muted/40">
        <CardContent className="flex min-h-36 items-center justify-center px-6 py-6">
          <p className="inline-flex items-center gap-2 text-base font-medium">
            <Plus className="size-4" />
            Add entry
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
