import { z } from "zod";

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Key name must be at least 2 characters.")
    .max(80, "Key name must be 80 characters or less."),
});

export type CreateApiKeyInput = z.input<typeof createApiKeySchema>;
