import { z } from "zod";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const postFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(150, "Title must be 150 characters or fewer."),
  // Empty means "generate from the title" (or keep the current one when editing)
  slug: z
    .string()
    .trim()
    .max(120, "URL must be 120 characters or fewer.")
    .refine(
      (value) => value === "" || SLUG_PATTERN.test(value),
      "Use lowercase letters, numbers and single hyphens.",
    ),
  excerpt: z.string().trim().max(300, "Excerpt must be 300 characters or fewer."),
  content: z
    .record(z.string(), z.unknown())
    .refine((value) => value.type === "doc", "Invalid article content."),
  categoryId: z.string(),
  tagIds: z.array(z.string()).max(20, "Use at most 20 tags."),
  featured: z.boolean(),
  seoTitle: z.string().trim().max(70, "SEO title must be 70 characters or fewer."),
  seoDescription: z
    .string()
    .trim()
    .max(160, "SEO description must be 160 characters or fewer."),
});

export type PostFormValues = z.infer<typeof postFormSchema>;