import { z } from "zod";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Shared by categories and tags (tags ignore the description). */
export const taxonomyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(50, "Name must be 50 characters or fewer."),
  // Empty means "generate from the name" (or keep the current one when editing)
  slug: z
    .string()
    .trim()
    .max(60, "URL must be 60 characters or fewer.")
    .refine(
      (value) => value === "" || SLUG_PATTERN.test(value),
      "Use lowercase letters, numbers and single hyphens.",
    ),
  description: z
    .string()
    .trim()
    .max(200, "Description must be 200 characters or fewer."),
});

export type TaxonomyFormValues = z.infer<typeof taxonomyFormSchema>;