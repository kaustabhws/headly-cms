"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  createProjectSchema,
  type CreateProjectInput,
} from "@/lib/validations/project";

type CreateProjectApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof CreateProjectInput, string>>;
};

export function CreateProjectDialog() {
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
      let result: CreateProjectApiResult;

      try {
        const response = await fetch("/api/projects", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
        });

        result = (await response.json()) as CreateProjectApiResult;
      } catch {
        const message = "Unable to create project right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (result.success) {
        toast.success("Project created.");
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
      <DialogTrigger className="h-full w-full appearance-none rounded-xl border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Card className="h-full min-h-72 border-dashed bg-card/60 py-0 transition-colors hover:bg-muted/40">
          <CardContent className="flex min-h-72 items-center justify-center px-6 py-8">
            <p className="inline-flex items-center gap-2 text-lg font-medium">
              <Plus className="size-5" />
              Create project
            </p>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>
            Start a new CMS workspace. You can add models and entries right
            after creation.
          </DialogDescription>
        </DialogHeader>

        <form id="create-project-form" onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              placeholder="Portfolio"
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
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              placeholder="Personal website content model and entries"
              aria-invalid={!!form.formState.errors.description}
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Optional. Keep it short so teammates can identify this project quickly.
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
            form="create-project-form"
            disabled={isPending || form.formState.isSubmitting}
          >
            {isPending ? "Creating..." : "Create project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
