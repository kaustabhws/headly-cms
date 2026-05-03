import { z } from "zod";

export const createContentTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Model name must be at least 2 characters.")
    .max(80, "Model name must be 80 characters or less."),
  description: z
    .string()
    .trim()
    .max(280, "Description must be 280 characters or less.")
    .optional()
    .or(z.literal("")),
  isSingleton: z.boolean().optional().default(false),
});

export type CreateContentTypeInput = z.input<typeof createContentTypeSchema>;
