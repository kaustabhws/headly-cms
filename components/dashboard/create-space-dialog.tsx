"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  createProjectSchema,
  type CreateProjectInput,
} from "@/lib/validations/project";

type CreateSpaceDialogProps = {
  className?: string;
};

type CreateSpaceApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof CreateProjectInput, string>>;
};

export function CreateSpaceDialog({ className }: CreateSpaceDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      let result: CreateSpaceApiResult;

      try {
        const response = await fetch("/api/spaces", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
        });

        result = (await response.json()) as CreateSpaceApiResult;
      } catch {
        const message = "Unable to create a space right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (result.success) {
        toast.success("Space created.");
        form.reset();
        setOpen(false);
        router.refresh();
        return;
      }

      if (result.fieldErrors?.name) {
        form.setError("name", {
          message: result.fieldErrors.name,
        });
      }

      if (result.fieldErrors?.description) {
        form.setError("description", {
          message: result.fieldErrors.description,
        });
      }

      if (result.message) {
        setFormError(result.message);
        toast.error(result.message);
      }
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);

        if (!nextOpen) {
          form.reset();
          setFormError(null);
        }
      }}
    >
      <DialogTrigger
        className={cn(buttonVariants({ size: "lg" }), "gap-2", className)}
      >
        <Plus className="size-4" />
        New Space
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create space</DialogTitle>
          <DialogDescription>
            A space keeps models, entries, and APIs isolated for each site or app.
          </DialogDescription>
        </DialogHeader>

        <form id="create-space-form" onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="space-name">Space name</Label>
            <Input
              id="space-name"
              placeholder="Manika Portfolio"
              aria-invalid={!!form.formState.errors.name}
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="space-description">Description</Label>
            <Textarea
              id="space-description"
              placeholder="Main content workspace for personal site"
              aria-invalid={!!form.formState.errors.description}
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Optional. Add a short description so your spaces are easy to scan.
              </p>
            )}
          </div>

          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isPending || form.formState.isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-space-form"
            disabled={isPending || form.formState.isSubmitting}
          >
            {isPending ? "Creating..." : "Create space"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
