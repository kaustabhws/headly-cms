import { z } from "zod";

export const fieldTypeOptions = [
  "TEXT",
  "LONG_TEXT",
  "RICH_TEXT",
  "NUMBER",
  "BOOLEAN",
  "DATE",
  "DATETIME",
  "URL",
  "EMAIL",
  "JSON",
  "MEDIA",
] as const;

export const createContentFieldSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Field name must be at least 2 characters.")
    .max(80, "Field name must be 80 characters or less."),
  type: z.enum(fieldTypeOptions),
  isRequired: z.boolean().optional().default(false),
  isList: z.boolean().optional().default(false),
});

export type CreateContentFieldInput = z.input<typeof createContentFieldSchema>;

export const updateContentFieldSchema = createContentFieldSchema.extend({
  order: z.number().int().nonnegative().optional(),
});

export type UpdateContentFieldInput = z.input<typeof updateContentFieldSchema>;
