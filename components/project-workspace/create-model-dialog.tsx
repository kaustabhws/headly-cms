"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  createContentTypeSchema,
  type CreateContentTypeInput,
} from "@/lib/validations/content-type";
import { cn } from "@/lib/utils";

type CreateModelDialogProps = {
  spaceSlug: string;
  compact?: boolean;
  className?: string;
};

type CreateModelApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof CreateContentTypeInput, string>>;
};

export function CreateModelDialog({
  spaceSlug,
  compact = false,
  className,
}: CreateModelDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateContentTypeInput>({
    resolver: zodResolver(createContentTypeSchema),
    defaultValues: {
      name: "",
      description: "",
      isSingleton: false,
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      let result: CreateModelApiResult;

      try {
        const response = await fetch(`/api/spaces/${spaceSlug}/models`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
        });

        result = (await response.json()) as CreateModelApiResult;
      } catch {
        const message = "Unable to create model right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (result.success) {
        toast.success("Model created.");
        form.reset({
          name: "",
          description: "",
          isSingleton: false,
        });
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
          form.reset({
            name: "",
            description: "",
            isSingleton: false,
          });
          setFormError(null);
        }
      }}
    >
      {compact ? (
        <DialogTrigger
          className={cn(
            buttonVariants({ size: "lg" }),
            "gap-2 rounded-xl",
            className,
          )}
        >
          <Plus className="size-4" />
          Create Model
        </DialogTrigger>
      ) : (
        <DialogTrigger className="h-full w-full appearance-none rounded-xl border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full min-h-56 border-dashed bg-card/60 py-0 transition-colors hover:bg-muted/40">
            <CardContent className="flex min-h-56 items-center justify-center px-6 py-8">
              <p className="inline-flex items-center gap-2 text-lg font-medium">
                <Plus className="size-5" />
                Create model
              </p>
            </CardContent>
          </Card>
        </DialogTrigger>
      )}

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create model</DialogTitle>
          <DialogDescription>
            Add a content model for this space. Field builder comes next.
          </DialogDescription>
        </DialogHeader>

        <form id="create-model-form" onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="model-name">Model name</Label>
            <Input
              id="model-name"
              placeholder="Blog post"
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
            <Label htmlFor="model-description">Description</Label>
            <Textarea
              id="model-description"
              placeholder="Content model for articles and news posts"
              aria-invalid={!!form.formState.errors.description}
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              className="mt-0.5 size-4 rounded border-input"
              {...form.register("isSingleton")}
            />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">Singleton model</span>
              <span className="block text-xs text-muted-foreground">
                Use this for one-off content like global settings or homepage hero.
              </span>
            </span>
          </label>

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
            form="create-model-form"
            disabled={isPending || form.formState.isSubmitting}
          >
            {isPending ? "Creating..." : "Create model"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
