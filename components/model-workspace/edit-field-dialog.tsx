"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ModelWorkspaceField } from "@/lib/models";
import {
  fieldTypeOptions,
  updateContentFieldSchema,
  type UpdateContentFieldInput,
} from "@/lib/validations/content-field";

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

type EditFieldDialogProps = {
  spaceSlug: string;
  modelApiName: string;
  field: ModelWorkspaceField;
};

type FieldApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof UpdateContentFieldInput, string>>;
};

export function EditFieldDialog({
  spaceSlug,
  modelApiName,
  field,
}: EditFieldDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const initialType = fieldTypeOptions.includes(
    field.type as (typeof fieldTypeOptions)[number],
  )
    ? (field.type as (typeof fieldTypeOptions)[number])
    : "TEXT";

  const form = useForm<UpdateContentFieldInput>({
    resolver: zodResolver(updateContentFieldSchema),
    defaultValues: {
      name: field.name,
      type: initialType,
      isRequired: field.isRequired,
      isList: field.isList,
      order: field.order,
    },
  });
  const selectedType = useWatch({
    control: form.control,
    name: "type",
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      let result: FieldApiResult;
      try {
        const response = await fetch(
          `/api/spaces/${spaceSlug}/models/${modelApiName}/fields/${field.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
          },
        );
        result = (await response.json()) as FieldApiResult;
      } catch {
        const message = "Unable to update field right now.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (!result.success) {
        if (result.fieldErrors?.name) {
          form.setError("name", {
            message: result.fieldErrors.name,
          });
        }
        if (result.fieldErrors?.type) {
          form.setError("type", {
            message: result.fieldErrors.type,
          });
        }
        if (result.message) {
          setFormError(result.message);
          toast.error(result.message);
        }
        return;
      }

      toast.success("Field updated.");
      setOpen(false);
      router.refresh();
    });
  });

  const deleteField = () => {
    startTransition(async () => {
      let result: FieldApiResult;
      try {
        const response = await fetch(
          `/api/spaces/${spaceSlug}/models/${modelApiName}/fields/${field.id}`,
          { method: "DELETE" },
        );
        result = (await response.json()) as FieldApiResult;
      } catch {
        toast.error("Unable to delete field right now.");
        return;
      }

      if (!result.success) {
        toast.error(result.message ?? "Unable to delete field.");
        return;
      }

      toast.success("Field deleted.");
      setDeleteOpen(false);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          form.reset({
            name: field.name,
            type: initialType,
            isRequired: field.isRequired,
            isList: field.isList,
            order: field.order,
          });
          setFormError(null);
        }
      }}
    >
      <DialogTrigger className={buttonVariants({ size: "sm", variant: "outline" })}>
        <span className="inline-flex items-center gap-2">
          <Pencil className="size-4" />
          Edit
        </span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit field</DialogTitle>
          <DialogDescription>
            Update display settings for this field.
          </DialogDescription>
        </DialogHeader>

        <form id={`edit-field-${field.id}`} onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`field-name-${field.id}`}>Field name</Label>
            <Input
              id={`field-name-${field.id}`}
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
            <Label htmlFor={`field-type-${field.id}`}>Field type</Label>
            <Select
              value={selectedType}
              onValueChange={(value) =>
                form.setValue("type", value as UpdateContentFieldInput["type"], {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger id={`field-type-${field.id}`}>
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

        <DialogFooter className="flex items-center justify-between gap-2 sm:justify-between">
          <Button
            type="button"
            variant="destructive"
            onClick={() => setDeleteOpen(true)}
            disabled={isPending}
          >
            <Trash2 className="size-4" />
            Delete
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={`edit-field-${field.id}`}
              disabled={isPending}
            >
              Save changes
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete field?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes <span className="font-medium">{field.name}</span> from this model.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                deleteField();
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
