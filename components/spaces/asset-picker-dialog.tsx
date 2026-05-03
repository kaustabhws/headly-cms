"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { AssetLibraryPanel, type AssetItem } from "@/components/spaces/asset-library-panel";

type AssetPickerDialogProps = {
  spaceSlug: string;
  initialAssets: AssetItem[];
  selectedAssetUrl?: string | null;
  triggerLabel?: string;
  onSelect: (asset: AssetItem) => void;
};

export function AssetPickerDialog({
  spaceSlug,
  initialAssets,
  selectedAssetUrl = null,
  triggerLabel = "Choose file",
  onSelect,
}: AssetPickerDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={buttonVariants({ variant: "outline" })}>
        <span className="inline-flex items-center gap-2">
          <ImagePlus className="size-4" />
          {triggerLabel}
        </span>
      </DialogTrigger>
      <DialogContent className="h-[88vh] w-[88vw] max-h-[88vh]! max-w-[88vw]! overflow-hidden">
        <DialogHeader>
          <DialogTitle>Asset Library</DialogTitle>
          <DialogDescription>
            Select an uploaded file or upload a new one.
          </DialogDescription>
        </DialogHeader>

        <div className="h-[76vh] overflow-y-auto pr-1">
          <AssetLibraryPanel
            spaceSlug={spaceSlug}
            initialAssets={initialAssets}
            mode="pick"
            selectedAssetUrl={selectedAssetUrl}
            onSelectAsset={(asset) => {
              onSelect(asset);
              setOpen(false);
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
