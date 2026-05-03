"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type SpaceSettingsPanelProps = {
  space: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    hasProductionEnvironment: boolean;
    modelCount: number;
    entryCount: number;
  };
};

type SpaceUpdateApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: {
    name?: string;
    description?: string;
  };
  space?: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    hasProductionEnvironment: boolean;
    updatedAt: string;
  };
};

type SpaceDeleteApiResult = {
  success: boolean;
  message?: string;
};

export function SpaceSettingsPanel({ space }: SpaceSettingsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState(space.name);
  const [description, setDescription] = useState(space.description ?? "");
  const [hasProductionEnvironment, setHasProductionEnvironment] = useState(
    space.hasProductionEnvironment,
  );
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [descriptionError, setDescriptionError] = useState<string | null>(null);

  const updateSettings = () => {
    setNameError(null);
    setDescriptionError(null);

    startTransition(async () => {
      let result: SpaceUpdateApiResult;
      try {
        const response = await fetch(`/api/spaces/${space.slug}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            description,
            hasProductionEnvironment,
          }),
        });
        result = (await response.json()) as SpaceUpdateApiResult;
      } catch {
        toast.error("Unable to update space settings right now.");
        return;
      }

      if (!result.success) {
        if (result.fieldErrors?.name) {
          setNameError(result.fieldErrors.name);
        }
        if (result.fieldErrors?.description) {
          setDescriptionError(result.fieldErrors.description);
        }
        toast.error(result.message ?? "Unable to update space settings.");
        return;
      }

      toast.success("Space settings updated.");
      router.refresh();
    });
  };

  const deleteSpace = () => {
    startTransition(async () => {
      let result: SpaceDeleteApiResult;
      try {
        const response = await fetch(`/api/spaces/${space.slug}`, {
          method: "DELETE",
        });
        result = (await response.json()) as SpaceDeleteApiResult;
      } catch {
        toast.error("Unable to delete space right now.");
        return;
      }

      if (!result.success) {
        toast.error(result.message ?? "Unable to delete space.");
        return;
      }

      toast.success("Space deleted.");
      setDeleteOpen(false);
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>General</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="space-name">Space name</Label>
            <Input
              id="space-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={!!nameError}
            />
            {nameError ? <p className="text-sm text-destructive">{nameError}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="space-description">Description</Label>
            <Textarea
              id="space-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              aria-invalid={!!descriptionError}
            />
            {descriptionError ? (
              <p className="text-sm text-destructive">{descriptionError}</p>
            ) : null}
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              className="mt-0.5 size-4 rounded border-input"
              checked={hasProductionEnvironment}
              onChange={(event) => setHasProductionEnvironment(event.target.checked)}
            />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">Production environment</span>
              <span className="block text-xs text-muted-foreground">
                Mark this space as production-ready for downstream integrations.
              </span>
            </span>
          </label>

          <div className="flex items-center gap-2">
            <Button type="button" onClick={updateSettings} disabled={isPending}>
              Save changes
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => {
                setName(space.name);
                setDescription(space.description ?? "");
                setHasProductionEnvironment(space.hasProductionEnvironment);
                setNameError(null);
                setDescriptionError(null);
              }}
            >
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Space Info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Slug: <span className="font-mono text-foreground">{space.slug}</span>
          </p>
          <p>Models: {space.modelCount}</p>
          <p>Entries: {space.entryCount}</p>
        </CardContent>
      </Card>

      <Card className="border-destructive/40 bg-card/80">
        <CardHeader>
          <CardTitle>Danger Zone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Deleting a space removes all models, entries, assets, and API keys permanently.
          </p>
          <div className="space-y-2">
            <Label htmlFor="confirm-delete">
              Type <span className="font-semibold">{space.name}</span> to confirm
            </Label>
            <Input
              id="confirm-delete"
              value={confirmDeleteText}
              onChange={(event) => setConfirmDeleteText(event.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending || confirmDeleteText !== space.name}
            onClick={() => setDeleteOpen(true)}
          >
            Delete Space
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this space?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes all models, entries, assets, and API keys in{" "}
              <span className="font-medium">{space.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending || confirmDeleteText !== space.name}
              onClick={(event) => {
                event.preventDefault();
                deleteSpace();
              }}
            >
              Delete Space
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
