"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { toSlug } from "@/lib/slug";
import {
  taxonomyFormSchema,
  type TaxonomyFormValues,
} from "@/lib/validations/taxonomy";

export type TaxonomyResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

type Parsed =
  | { data: TaxonomyFormValues; error?: undefined }
  | { data?: undefined; error: string };

const FORBIDDEN: TaxonomyResult = {
  ok: false,
  error: "You don't have permission to do that.",
};
const GENERIC_ERROR: TaxonomyResult = {
  ok: false,
  error: "Something went wrong. Please try again.",
};

async function isAllowed() {
  const user = await requireUser();
  return can(user, "taxonomy:manage");
}

function parse(input: unknown): Parsed {
  const parsed = taxonomyFormSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  return { data: parsed.data };
}

/** Categories and tags appear in the header, footer and listing pages. */
function refreshSite() {
  revalidatePath("/", "layout");
}

/* ------------------------------ Categories ------------------------------ */

export async function createCategory(input: unknown): Promise<TaxonomyResult> {
  if (!(await isAllowed())) return FORBIDDEN;
  const result = parse(input);
  if (result.error !== undefined) return { ok: false, error: result.error };
  const { name, slug: rawSlug, description } = result.data;

  const slug = rawSlug || toSlug(name);
  if (!slug) return { ok: false, error: "Use letters or numbers in the name." };

  const clash = await db.category.findFirst({
    where: {
      OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
    },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, error: "A category with this name or URL already exists." };
  }

  try {
    await db.category.create({
      data: { name, slug, description: description || null },
    });
  } catch (error) {
    console.error("Creating category failed:", error);
    return GENERIC_ERROR;
  }
  refreshSite();
  return { ok: true, message: "Category created." };
}

export async function updateCategory(
  id: string,
  input: unknown,
): Promise<TaxonomyResult> {
  if (!(await isAllowed())) return FORBIDDEN;
  const result = parse(input);
  if (result.error !== undefined) return { ok: false, error: result.error };
  const { name, slug: rawSlug, description } = result.data;

  const existing = await db.category.findUnique({
    where: { id },
    select: { slug: true },
  });
  if (!existing) return { ok: false, error: "Category not found." };

  // A blank URL keeps the current one so existing links don't break
  const slug = rawSlug || existing.slug;

  const clash = await db.category.findFirst({
    where: {
      id: { not: id },
      OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
    },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, error: "A category with this name or URL already exists." };
  }

  try {
    await db.category.update({
      where: { id },
      data: { name, slug, description: description || null },
    });
  } catch (error) {
    console.error("Updating category failed:", error);
    return GENERIC_ERROR;
  }
  refreshSite();
  return { ok: true, message: "Category updated." };
}

export async function deleteCategory(id: string): Promise<TaxonomyResult> {
  if (!(await isAllowed())) return FORBIDDEN;
  try {
    // Articles in this category are kept and become uncategorized
    await db.category.delete({ where: { id } });
  } catch (error) {
    console.error("Deleting category failed:", error);
    return { ok: false, error: "Category not found or already deleted." };
  }
  refreshSite();
  return { ok: true, message: "Category deleted." };
}

/* --------------------------------- Tags --------------------------------- */

export async function createTag(input: unknown): Promise<TaxonomyResult> {
  if (!(await isAllowed())) return FORBIDDEN;
  const result = parse(input);
  if (result.error !== undefined) return { ok: false, error: result.error };
  const { name, slug: rawSlug } = result.data;

  const slug = rawSlug || toSlug(name);
  if (!slug) return { ok: false, error: "Use letters or numbers in the name." };

  const clash = await db.tag.findFirst({
    where: {
      OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
    },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, error: "A tag with this name or URL already exists." };
  }

  try {
    await db.tag.create({ data: { name, slug } });
  } catch (error) {
    console.error("Creating tag failed:", error);
    return GENERIC_ERROR;
  }
  refreshSite();
  return { ok: true, message: "Tag created." };
}

export async function updateTag(
  id: string,
  input: unknown,
): Promise<TaxonomyResult> {
  if (!(await isAllowed())) return FORBIDDEN;
  const result = parse(input);
  if (result.error !== undefined) return { ok: false, error: result.error };
  const { name, slug: rawSlug } = result.data;

  const existing = await db.tag.findUnique({
    where: { id },
    select: { slug: true },
  });
  if (!existing) return { ok: false, error: "Tag not found." };

  const slug = rawSlug || existing.slug;

  const clash = await db.tag.findFirst({
    where: {
      id: { not: id },
      OR: [{ slug }, { name: { equals: name, mode: "insensitive" } }],
    },
    select: { id: true },
  });
  if (clash) {
    return { ok: false, error: "A tag with this name or URL already exists." };
  }

  try {
    await db.tag.update({ where: { id }, data: { name, slug } });
  } catch (error) {
    console.error("Updating tag failed:", error);
    return GENERIC_ERROR;
  }
  refreshSite();
  return { ok: true, message: "Tag updated." };
}

export async function deleteTag(id: string): Promise<TaxonomyResult> {
  if (!(await isAllowed())) return FORBIDDEN;
  try {
    // The tag is simply removed from every article that used it
    await db.tag.delete({ where: { id } });
  } catch (error) {
    console.error("Deleting tag failed:", error);
    return { ok: false, error: "Tag not found or already deleted." };
  }
  refreshSite();
  return { ok: true, message: "Tag deleted." };
}