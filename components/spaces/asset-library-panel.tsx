"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Download, ImageIcon, MoreVertical, Pencil, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type AssetItem = {
  id: string;
  projectId: string;
  uploadedById: string | null;
  publicId: string;
  resourceType: string;
  format: string | null;
  bytes: number;
  width: number | null;
  height: number | null;
  originalFilename: string | null;
  url: string;
  secureUrl: string;
  createdAt: string;
  updatedAt: string;
};

type ListAssetsResult = {
  success: boolean;
  assets?: AssetItem[];
  message?: string;
};

type UploadAssetResult = {
  success: boolean;
  asset?: AssetItem;
  message?: string;
};

type DeleteAssetResult = {
  success: boolean;
  message?: string;
};

type RenameAssetResult = {
  success: boolean;
  asset?: AssetItem;
  message?: string;
  fieldErrors?: {
    name?: string;
  };
};

type AssetLibraryPanelProps = {
  spaceSlug: string;
  initialAssets: AssetItem[];
  mode?: "manage" | "pick";
  selectedAssetUrl?: string | null;
  onSelectAsset?: (asset: AssetItem) => void;
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString();
}

export function AssetLibraryPanel({
  spaceSlug,
  initialAssets,
  mode = "manage",
  selectedAssetUrl = null,
  onSelectAsset,
}: AssetLibraryPanelProps) {
  const [assets, setAssets] = useState<AssetItem[]>(initialAssets);
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);
  const [assetPendingDelete, setAssetPendingDelete] = useState<AssetItem | null>(null);
  const [renamingAsset, setRenamingAsset] = useState<AssetItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredAssets = useMemo(() => {
    const term = normalize(query);
    if (!term) {
      return assets;
    }

    return assets.filter((asset) => {
      const byFileName = normalize(asset.originalFilename ?? "").includes(term);
      const byPublicId = normalize(asset.publicId).includes(term);
      const byFormat = normalize(asset.format ?? "").includes(term);
      return byFileName || byPublicId || byFormat;
    });
  }, [assets, query]);

  const refreshAssets = () => {
    startTransition(async () => {
      let result: ListAssetsResult;
      try {
        const response = await fetch(`/api/spaces/${spaceSlug}/assets`);
        result = (await response.json()) as ListAssetsResult;
      } catch {
        toast.error("Unable to refresh assets right now.");
        return;
      }

      if (!result.success || !result.assets) {
        toast.error(result.message ?? "Unable to load assets.");
        return;
      }

      setAssets(result.assets);
    });
  };

  useEffect(() => {
    refreshAssets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uploadAsset = async (file: File) => {
    if (!file) {
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/spaces/${spaceSlug}/assets`, {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as UploadAssetResult;

      if (!result.success || !result.asset) {
        toast.error(result.message ?? "Unable to upload asset.");
        setIsUploading(false);
        return;
      }

      setAssets((prev) => [result.asset as AssetItem, ...prev]);
      toast.success("Asset uploaded.");
    } catch {
      toast.error("Unable to upload asset right now.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const deleteAsset = (asset: AssetItem) => {
    setDeletingAssetId(asset.id);
    startTransition(async () => {
      let result: DeleteAssetResult;
      try {
        const response = await fetch(
          `/api/spaces/${spaceSlug}/assets/${asset.id}`,
          { method: "DELETE" },
        );
        result = (await response.json()) as DeleteAssetResult;
      } catch {
        toast.error("Unable to delete asset right now.");
        setDeletingAssetId(null);
        return;
      }

      if (!result.success) {
        toast.error(result.message ?? "Unable to delete asset.");
        setDeletingAssetId(null);
        return;
      }

      setAssets((prev) => prev.filter((item) => item.id !== asset.id));
      setDeletingAssetId(null);
      setAssetPendingDelete((current) => (current?.id === asset.id ? null : current));
      toast.success("Asset deleted.");
    });
  };

  const startRename = (asset: AssetItem) => {
    setRenameError(null);
    setRenamingAsset(asset);
    setRenameValue(asset.originalFilename ?? asset.publicId);
  };

  const renameAsset = () => {
    if (!renamingAsset) {
      return;
    }

    setRenameError(null);
    startTransition(async () => {
      let result: RenameAssetResult;
      try {
        const response = await fetch(
          `/api/spaces/${spaceSlug}/assets/${renamingAsset.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: renameValue,
            }),
          },
        );
        result = (await response.json()) as RenameAssetResult;
      } catch {
        toast.error("Unable to rename asset right now.");
        return;
      }

      if (!result.success || !result.asset) {
        const message = result.fieldErrors?.name ?? result.message ?? "Unable to rename asset.";
        setRenameError(message);
        toast.error(message);
        return;
      }

      setAssets((prev) =>
        prev.map((asset) => (asset.id === result.asset?.id ? result.asset : asset)),
      );
      setRenamingAsset(null);
      setRenameValue("");
      toast.success("Asset renamed.");
    });
  };

  const downloadAsset = (asset: AssetItem) => {
    const link = document.createElement("a");
    link.href = asset.secureUrl || asset.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.download = asset.originalFilename ?? `${asset.publicId}.${asset.format ?? "file"}`;
    link.click();
    toast.success("Download started.");
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search assets..."
          className="max-w-md"
        />

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,video/*,.pdf,.zip,.json,.txt,.md"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void uploadAsset(file);
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-4" />
            {isUploading ? "Uploading..." : "Upload"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={isPending || isUploading}
            onClick={refreshAssets}
          >
            Refresh
          </Button>
        </div>
      </div>

      {filteredAssets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/80 bg-card/60 px-4 py-10 text-center text-sm text-muted-foreground">
          No assets found. Upload files to start your library.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredAssets.map((asset) => {
            const isImage = asset.resourceType === "image";
            const isSelected =
              selectedAssetUrl === asset.secureUrl || selectedAssetUrl === asset.url;
            return (
              <article
                key={asset.id}
                className={cn(
                  "overflow-hidden rounded-xl border bg-card/80 transition-colors",
                  isSelected ? "border-primary" : "border-border/80",
                )}
              >
                <div className="relative h-40 bg-muted/40">
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={asset.secureUrl}
                      alt={asset.originalFilename ?? asset.publicId}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <ImageIcon className="size-8" />
                    </div>
                  )}
                </div>

                <div className="space-y-3 p-3">
                  <div className="space-y-1">
                    <p className="truncate text-sm font-medium">
                      {asset.originalFilename ?? asset.publicId}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {asset.format?.toUpperCase() ?? asset.resourceType.toUpperCase()} -{" "}
                      {formatBytes(asset.bytes)} - {formatDate(asset.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {mode === "pick" ? (
                      <Button
                        size="sm"
                        onClick={() => onSelectAsset?.(asset)}
                        className="w-full"
                      >
                        {isSelected ? "Selected" : "Select"}
                      </Button>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startRename(asset)}
                        >
                          <Pencil className="size-4" />
                          Rename
                        </Button>

                        <DropdownMenu>
                          <DropdownMenuTrigger className="inline-flex size-8 items-center justify-center rounded-md border border-border/70 text-muted-foreground hover:bg-muted/40 hover:text-foreground">
                            <MoreVertical className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => downloadAsset(asset)}>
                              <Download className="size-4" />
                              Download
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={deletingAssetId === asset.id}
                              onClick={() => setAssetPendingDelete(asset)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={!!renamingAsset}
        onOpenChange={(open) => {
          if (!open) {
            setRenamingAsset(null);
            setRenameValue("");
            setRenameError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename file</DialogTitle>
            <DialogDescription>
              Update how this asset appears in your library.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              placeholder="New file name"
              aria-invalid={!!renameError}
            />
            {renameError ? (
              <p className="text-sm text-destructive">{renameError}</p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRenamingAsset(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="button" onClick={renameAsset} disabled={isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!assetPendingDelete}
        onOpenChange={(open) => {
          if (!open) {
            setAssetPendingDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete asset?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes{" "}
              <span className="font-medium">
                {assetPendingDelete?.originalFilename ?? assetPendingDelete?.publicId}
              </span>{" "}
              from this space.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending || !assetPendingDelete}
              onClick={(event) => {
                event.preventDefault();
                if (!assetPendingDelete) {
                  return;
                }
                deleteAsset(assetPendingDelete);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
