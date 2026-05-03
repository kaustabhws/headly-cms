import { z } from "zod";

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters.")
    .max(80, "Project name must be 80 characters or less."),
  description: z
    .string()
    .trim()
    .max(280, "Description must be 280 characters or less.")
    .optional()
    .or(z.literal("")),
});

export type CreateProjectInput = z.input<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.extend({
  hasProductionEnvironment: z.boolean().optional().default(false),
});

export type UpdateProjectInput = z.input<typeof updateProjectSchema>;
