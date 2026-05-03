"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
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
import {
  createContentFieldSchema,
  fieldTypeOptions,
  type CreateContentFieldInput,
} from "@/lib/validations/content-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const fieldTypeLabels: Record<(typeof fieldTypeOptions)[number], string> = {
  TEXT: "Text",
  LONG_TEXT: "Long text",
  RICH_TEXT: "Rich text",
  NUMBER: "Number",
  BOOLEAN: "Boolean",
  DATE: "Date",
  DATETIME: "Date & time",
  URL: "URL",
  EMAIL: "Email",
  JSON: "JSON",
  MEDIA: "File",
};

type CreateFieldDialogProps = {
  spaceSlug: string;
  modelApiName: string;
};

type CreateFieldApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof CreateContentFieldInput, string>>;
};

export function CreateFieldDialog({
  spaceSlug,
  modelApiName,
}: CreateFieldDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateContentFieldInput>({
    resolver: zodResolver(createContentFieldSchema),
    defaultValues: {
      name: "",
      type: "TEXT",
      isRequired: false,
      isList: false,
    },
  });
  const selectedType = useWatch({
    control: form.control,
    name: "type",
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      let result: CreateFieldApiResult;

      try {
        const response = await fetch(
          `/api/spaces/${spaceSlug}/models/${modelApiName}/fields`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
          },
        );

        result = (await response.json()) as CreateFieldApiResult;
      } catch {
        const message = "Unable to create field right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (result.success) {
        toast.success("Field created.");
        form.reset({
          name: "",
          type: "TEXT",
          isRequired: false,
          isList: false,
        });
        setOpen(false);
        router.refresh();
        return;
      }

      if (result.fieldErrors?.name) {
        form.setError("name", { message: result.fieldErrors.name });
      }

      if (result.fieldErrors?.type) {
        form.setError("type", { message: result.fieldErrors.type });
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
            type: "TEXT",
            isRequired: false,
            isList: false,
          });
          setFormError(null);
        }
      }}
    >
      <DialogTrigger className="h-full w-full appearance-none rounded-xl border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <Card className="h-full min-h-36 border-dashed bg-card/60 py-0 transition-colors hover:bg-muted/40">
          <CardContent className="flex min-h-36 items-center justify-center px-6 py-6">
            <p className="inline-flex items-center gap-2 text-base font-medium">
              <Plus className="size-4" />
              Add field
            </p>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create field</DialogTitle>
          <DialogDescription>
            Define one field for this model. You can add more anytime.
          </DialogDescription>
        </DialogHeader>

        <form id="create-field-form" onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="field-name">Field name</Label>
            <Input
              id="field-name"
              placeholder="Title"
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
            <Label htmlFor="field-type">Field type</Label>
            <Select
              value={selectedType}
              onValueChange={(value) =>
                form.setValue("type", value as CreateContentFieldInput["type"], {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger id="field-type">
                <SelectValue placeholder="Choose field type" />
              </SelectTrigger>
              <SelectContent>
              {fieldTypeOptions.map((type) => (
                <SelectItem key={type} value={type}>
                  {fieldTypeLabels[type]}
                </SelectItem>
              ))}
              </SelectContent>
            </Select>
            {form.formState.errors.type ? (
              <p className="text-sm text-destructive">
                {form.formState.errors.type.message}
              </p>
            ) : null}
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              className="size-4 rounded border-input"
              {...form.register("isRequired")}
            />
            <span className="text-sm">Required field</span>
          </label>

          <label className="flex items-center gap-2 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              className="size-4 rounded border-input"
              {...form.register("isList")}
            />
            <span className="text-sm">Allow multiple values (array)</span>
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
            form="create-field-form"
            disabled={isPending || form.formState.isSubmitting}
          >
            {isPending ? "Creating..." : "Create field"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
