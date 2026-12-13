import slugify from "slugify";
import { db } from "@/lib/db";

export function toSlug(text: string): string {
  return slugify(text, { lower: true, strict: true, trim: true });
}

export async function isSlugTaken(
  slug: string,
  excludeId?: string,
): Promise<boolean> {
  const existing = await db.post.findFirst({
    where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { id: true },
  });
  return existing !== null;
}

/** "my-title", then "my-title-2", "my-title-3"... until one is free. */
export async function generateUniqueSlug(
  title: string,
  excludeId?: string,
): Promise<string> {
  const root = toSlug(title) || "article";
  let candidate = root;
  for (let attempt = 2; attempt <= 50; attempt++) {
    if (!(await isSlugTaken(candidate, excludeId))) return candidate;
    candidate = `${root}-${attempt}`;
  }
  return `${root}-${Date.now()}`;
}