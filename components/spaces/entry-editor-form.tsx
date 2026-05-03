"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EllipsisVertical, ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { AssetPickerDialog } from "@/components/spaces/asset-picker-dialog";
import type { AssetItem } from "@/components/spaces/asset-library-panel";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { EntryEditorEntry, EntryEditorModel, ModelWorkspaceField } from "@/lib/models";

type EntryEditorFormProps = {
  spaceSlug: string;
  model: EntryEditorModel;
  entry?: EntryEditorEntry | null;
  initialAssets: AssetItem[];
};

type EntryApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  entry?: {
    id: string;
    slug: string | null;
    status: "DRAFT" | "UNPUBLISHED" | "PUBLISHED" | "ARCHIVED";
  };
};

type EntryStatusValue = "DRAFT" | "UNPUBLISHED" | "PUBLISHED" | "ARCHIVED";
const UNSET_BOOLEAN_VALUE = "__unset_boolean__";

function getInputTypeForField(fieldType: ModelWorkspaceField["type"]) {
  switch (fieldType) {
    case "EMAIL":
      return "email";
    case "URL":
    case "MEDIA":
      return "url";
    case "NUMBER":
      return "number";
    case "DATE":
      return "date";
    case "DATETIME":
      return "datetime-local";
    default:
      return "text";
  }
}

function isTextareaField(fieldType: ModelWorkspaceField["type"]) {
  return fieldType === "LONG_TEXT" || fieldType === "RICH_TEXT" || fieldType === "JSON";
}

function normalizeLabel(value: string) {
  return value
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^\w|\s\w)/g, (match) => match.toUpperCase());
}

function isLikelyImageUrl(value: string) {
  return /\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(value);
}

function isoToDateInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toISOString().slice(0, 10);
}

function isoToDateTimeInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function valueToInput(field: ModelWorkspaceField, value: unknown) {
  if (value === null || value === undefined) {
    return "";
  }

  if (field.isList && Array.isArray(value)) {
    return value.map((item) => String(item)).join("\n");
  }

  if (field.type === "BOOLEAN") {
    if (typeof value === "boolean") {
      return value ? "true" : "false";
    }
    if (value === "true" || value === "false") {
      return String(value);
    }
    return "";
  }

  if (field.type === "JSON") {
    if (typeof value === "string") {
      return value;
    }
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return "";
    }
  }

  if (field.type === "DATE" && typeof value === "string") {
    return isoToDateInput(value);
  }

  if (field.type === "DATETIME" && typeof value === "string") {
    return isoToDateTimeInput(value);
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return "";
    }
  }

  return String(value);
}

function buildEntryData(fields: ModelWorkspaceField[], values: Record<string, string>) {
  const data: Record<string, unknown> = {};

  for (const field of fields) {
    const raw = values[field.apiName] ?? "";

    if (field.isList) {
      if (raw.trim().length === 0) {
        if (field.isRequired) {
          data[field.apiName] = [];
        }
        continue;
      }

      data[field.apiName] = raw
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      continue;
    }

    if (field.type === "BOOLEAN") {
      if (raw === "true" || raw === "false") {
        data[field.apiName] = raw;
      } else if (field.isRequired) {
        data[field.apiName] = "";
      }
      continue;
    }

    if (raw.trim().length > 0) {
      data[field.apiName] = raw.trim();
    } else if (field.isRequired) {
      data[field.apiName] = "";
    }
  }

  return data;
}

function hasFieldInputValue(field: ModelWorkspaceField, raw: string) {
  if (field.isList) {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .some((line) => line.length > 0);
  }

  if (field.type === "BOOLEAN") {
    return raw === "true" || raw === "false";
  }

  return raw.trim().length > 0;
}

function validateFieldInputs(
  fields: ModelWorkspaceField[],
  values: Record<string, string>,
) {
  const errors: Record<string, string> = {};
  let hasAnyFieldValue = false;

  for (const field of fields) {
    const raw = values[field.apiName] ?? "";
    const hasValue = hasFieldInputValue(field, raw);

    if (hasValue) {
      hasAnyFieldValue = true;
    }

    if (field.isRequired && !hasValue) {
      errors[field.apiName] = `${field.apiName} is required.`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return {
      valid: false as const,
      fieldErrors: errors,
      formError: "Please fix required fields before saving.",
    };
  }

  if (fields.length > 0 && !hasAnyFieldValue) {
    return {
      valid: false as const,
      fieldErrors: {},
      formError: "Fill at least one field before saving this entry.",
    };
  }

  return { valid: true as const, fieldErrors: {}, formError: null };
}

function payloadToFieldValues(
  fields: ModelWorkspaceField[],
  payload: unknown,
): Record<string, string> {
  const data =
    typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};

  const values: Record<string, string> = {};
  for (const field of fields) {
    values[field.apiName] = valueToInput(field, data[field.apiName]);
  }
  return values;
}

export function EntryEditorForm({
  spaceSlug,
  model,
  entry,
  initialAssets,
}: EntryEditorFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const initialValues = useMemo(
    () => payloadToFieldValues(model.fields, entry?.data),
    [entry?.data, model.fields],
  );

  const [entrySlug, setEntrySlug] = useState(entry?.slug ?? "");
  const [currentStatus, setCurrentStatus] = useState<EntryStatusValue>(
    entry?.status ?? "DRAFT",
  );
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [assets, setAssets] = useState<AssetItem[]>(initialAssets);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const isEditing = !!entry;

  const entryPathBase = `/dashboard/spaces/${spaceSlug}/models/${model.apiName}`;

  const persistEntry = (nextStatus: EntryStatusValue) => {
    setFormError(null);
    setFieldErrors({});

    const validation = validateFieldInputs(model.fields, values);
    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.formError);
      if (validation.formError) {
        toast.error(validation.formError);
      }
      return;
    }

    startTransition(async () => {
      let result: EntryApiResult;
      const payload = {
        slug: entrySlug.trim() || undefined,
        status: nextStatus,
        data: buildEntryData(model.fields, values),
      };

      try {
        const response = await fetch(
          isEditing
            ? `/api/spaces/${spaceSlug}/models/${model.apiName}/entries/${entry.id}`
            : `/api/spaces/${spaceSlug}/models/${model.apiName}/entries`,
          {
            method: isEditing ? "PATCH" : "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          },
        );

        result = (await response.json()) as EntryApiResult;
      } catch {
        const message = "Unable to save entry right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (!result.success || !result.entry) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        if (result.message) {
          setFormError(result.message);
          toast.error(result.message);
        }
        return;
      }

      setCurrentStatus(result.entry.status);
      setEntrySlug(result.entry.slug ?? "");

      if (!isEditing) {
        toast.success("Entry created.");
        router.replace(`${entryPathBase}/entries/${result.entry.id}`);
        router.refresh();
        return;
      }

      toast.success(
        nextStatus === "PUBLISHED" ? "Entry published." : "Draft saved.",
      );
      router.refresh();
    });
  };

  const deleteEntry = () => {
    if (!entry) {
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/spaces/${spaceSlug}/models/${model.apiName}/entries/${entry.id}`,
          { method: "DELETE" },
        );
        const result = (await response.json()) as EntryApiResult;
        if (!result.success) {
          const message = result.message ?? "Unable to delete this entry.";
          setFormError(message);
          toast.error(message);
          return;
        }
        toast.success("Entry deleted.");
        setIsDeleteDialogOpen(false);
        router.push(`/dashboard/spaces/${spaceSlug}`);
        router.refresh();
      } catch {
        const message = "Unable to delete this entry right now.";
        setFormError(message);
        toast.error(message);
      }
    });
  };

  const runEntryAction = (action: "unpublish" | "archive" | "duplicate") => {
    setFormError(null);
    setFieldErrors({});

    if (!entry) {
      return;
    }

    startTransition(async () => {
      try {
        if (action === "duplicate") {
          const response = await fetch(
            `/api/spaces/${spaceSlug}/models/${model.apiName}/entries/${entry.id}`,
            { method: "POST" },
          );
          const result = (await response.json()) as EntryApiResult;
          if (!result.success || !result.entry) {
            const message = result.message ?? "Unable to duplicate this entry.";
            setFormError(message);
            toast.error(message);
            return;
          }
          toast.success("Entry duplicated.");
          router.push(`${entryPathBase}/entries/${result.entry.id}`);
          router.refresh();
          return;
        }

        const nextStatus: EntryStatusValue =
          action === "archive" ? "ARCHIVED" : "UNPUBLISHED";
        const validation = validateFieldInputs(model.fields, values);
        if (!validation.valid) {
          setFieldErrors(validation.fieldErrors);
          setFormError(validation.formError);
          if (validation.formError) {
            toast.error(validation.formError);
          }
          return;
        }

        const response = await fetch(
          `/api/spaces/${spaceSlug}/models/${model.apiName}/entries/${entry.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              slug: entrySlug.trim() || undefined,
              status: nextStatus,
              data: buildEntryData(model.fields, values),
            }),
          },
        );

        const result = (await response.json()) as EntryApiResult;
        if (!result.success || !result.entry) {
          const message = result.message ?? "Unable to update this entry.";
          setFormError(message);
          toast.error(message);
          return;
        }

        setCurrentStatus(result.entry.status);
        setEntrySlug(result.entry.slug ?? "");
        toast.success(action === "archive" ? "Entry archived." : "Entry unpublished.");
        router.refresh();
      } catch {
        const message = "Unable to complete this action right now.";
        setFormError(message);
        toast.error(message);
      }
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/spaces/${spaceSlug}?model=${model.apiName}`}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
            >
              Back
            </Link>
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {model.apiName}
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {entrySlug.trim() || (isEditing ? "Untitled entry" : `New ${model.name} entry`)}
          </h2>
          {isEditing ? (
            <p className="text-xs text-muted-foreground">Current status: {currentStatus}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => persistEntry("DRAFT")}
          >
            Save Draft
          </Button>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => persistEntry("PUBLISHED")}
          >
            Publish Update
          </Button>

          {isEditing ? (
            <DropdownMenu>
              <DropdownMenuTrigger className={buttonVariants({ variant: "outline", size: "icon" })}>
                <EllipsisVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => runEntryAction("unpublish")}>
                  Unpublish
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runEntryAction("archive")}>
                  Archive
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runEntryAction("duplicate")}>
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </header>

      <section className="space-y-4 rounded-2xl border border-border/80 bg-card/80 p-5">
        <div className="space-y-2">
          <div className="space-y-2">
            <Label htmlFor="entry-slug">Entry slug (optional)</Label>
            <Input
              id="entry-slug"
              placeholder="homepage-hero"
              value={entrySlug}
              onChange={(event) => setEntrySlug(event.target.value)}
              aria-invalid={!!fieldErrors.slug}
            />
            {fieldErrors.slug ? (
              <p className="text-sm text-destructive">{fieldErrors.slug}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4">
          {model.fields.map((field) => {
            const rawValue = values[field.apiName] ?? "";
            const error = fieldErrors[field.apiName];
            const help = field.isList
              ? "One value per line."
              : `${normalizeLabel(field.type)}${field.isRequired ? " - required" : ""}`;

            return (
              <div key={field.id} className="space-y-2">
                <Label htmlFor={`field-${field.id}`}>
                  {field.name}
                  {field.isRequired ? <span className="text-destructive"> *</span> : null}
                </Label>

                {field.isList ? (
                  <Textarea
                    id={`field-${field.id}`}
                    placeholder={help}
                    value={rawValue}
                    onChange={(event) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.apiName]: event.target.value,
                      }))
                    }
                    aria-invalid={!!error}
                  />
                ) : field.type === "BOOLEAN" ? (
                  <Select
                    value={
                      rawValue === "true" || rawValue === "false"
                        ? rawValue
                        : null
                    }
                    onValueChange={(value) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.apiName]:
                          value === UNSET_BOOLEAN_VALUE || value === null ? "" : value,
                      }))
                    }
                  >
                    <SelectTrigger id={`field-${field.id}`}>
                      <SelectValue
                        placeholder={
                          field.isRequired ? "Choose true/false" : "Not set"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {!field.isRequired ? (
                        <SelectItem value={UNSET_BOOLEAN_VALUE}>Not set</SelectItem>
                      ) : null}
                      <SelectItem value="true">true</SelectItem>
                      <SelectItem value="false">false</SelectItem>
                    </SelectContent>
                  </Select>
                ) : field.type === "MEDIA" ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <AssetPickerDialog
                        spaceSlug={spaceSlug}
                        initialAssets={assets}
                        selectedAssetUrl={rawValue || null}
                        onSelect={(asset) => {
                          setValues((prev) => ({
                            ...prev,
                            [field.apiName]: asset.secureUrl || asset.url,
                          }));
                          setAssets((prev) => {
                            const exists = prev.some((item) => item.id === asset.id);
                            if (exists) {
                              return prev;
                            }
                            return [asset, ...prev];
                          });
                        }}
                      />
                      {rawValue ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setValues((prev) => ({
                              ...prev,
                              [field.apiName]: "",
                            }))
                          }
                        >
                          <X className="size-4" />
                          Clear
                        </Button>
                      ) : null}
                    </div>

                    <Input
                      id={`field-${field.id}`}
                      type="url"
                      placeholder="No file selected"
                      value={rawValue}
                      onChange={(event) =>
                        setValues((prev) => ({
                          ...prev,
                          [field.apiName]: event.target.value,
                        }))
                      }
                      aria-invalid={!!error}
                    />

                    {rawValue ? (
                      <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
                        {isLikelyImageUrl(rawValue) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={rawValue}
                            alt={field.name}
                            className="max-h-56 w-full rounded-md object-contain"
                          />
                        ) : (
                          <a
                            href={rawValue}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                          >
                            <ImageIcon className="size-4" />
                            Open selected file
                          </a>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : isTextareaField(field.type) ? (
                  <Textarea
                    id={`field-${field.id}`}
                    placeholder={help}
                    value={rawValue}
                    onChange={(event) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.apiName]: event.target.value,
                      }))
                    }
                    aria-invalid={!!error}
                  />
                ) : (
                  <Input
                    id={`field-${field.id}`}
                    type={getInputTypeForField(field.type)}
                    placeholder={help}
                    value={rawValue}
                    onChange={(event) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.apiName]: event.target.value,
                      }))
                    }
                    aria-invalid={!!error}
                  />
                )}

                {error ? (
                  <p className="text-sm text-destructive">{error}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">{help}</p>
                )}
              </div>
            );
          })}
        </div>

        {model.fields.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/70 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
            This model has no fields yet. You can still save an empty entry.
          </p>
        ) : null}

        {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
      </section>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This action permanently removes this entry from the model.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                deleteEntry();
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
