"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { generateUniqueSlug, isSlugTaken } from "@/lib/slug";
import { calculateReadingTime, extractPlainText } from "@/lib/tiptap";
import { postFormSchema, type PostFormValues } from "@/lib/validations/post";

export type SavePostResult =
  | { ok: true; id: string; slug: string }
  | { ok: false; error: string };

type ParsedInput =
  | { data: PostFormValues; error?: undefined }
  | { data?: undefined; error: string };

const MAX_CONTENT_CHARS = 1_000_000;

function parseInput(input: unknown): ParsedInput {
  const parsed = postFormSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid article data." };
  }
  if (JSON.stringify(parsed.data.content).length > MAX_CONTENT_CHARS) {
    return { error: "This article is too large to save." };
  }
  return { data: parsed.data };
}

/** Ignore category and tag ids that don't exist (deleted in the meantime). */
async function resolveRelations(categoryId: string, tagIds: string[]) {
  const [category, tags] = await Promise.all([
    categoryId
      ? db.category.findUnique({ where: { id: categoryId }, select: { id: true } })
      : null,
    tagIds.length > 0
      ? db.tag.findMany({ where: { id: { in: tagIds } }, select: { id: true } })
      : [],
  ]);
  return {
    categoryId: category?.id ?? null,
    tagIds: tags.map((tag) => tag.id),
  };
}

export async function createPost(input: unknown): Promise<SavePostResult> {
  const user = await requireUser();
  if (!can(user, "post:create")) {
    return { ok: false, error: "You can't create articles." };
  }

  const result = parseInput(input);
  if (result.error !== undefined) return { ok: false, error: result.error };
  const { data } = result;

  let slug: string;
  if (data.slug) {
    if (await isSlugTaken(data.slug)) {
      return { ok: false, error: "That URL is already used by another article." };
    }
    slug = data.slug;
  } else {
    slug = await generateUniqueSlug(data.title);
  }

  const relations = await resolveRelations(data.categoryId, data.tagIds);
  const contentText = extractPlainText(data.content);

  try {
    const post = await db.post.create({
      data: {
        title: data.title,
        slug,
        excerpt: data.excerpt || null,
        content: data.content as unknown as Prisma.InputJsonValue,
        contentText,
        readingTime: calculateReadingTime(contentText),
        status: "DRAFT",
        // Only editors and admins decide what is featured
        featured: can(user, "post:publish") ? data.featured : false,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        authorId: user.id,
        categoryId: relations.categoryId,
        tags: { connect: relations.tagIds.map((id) => ({ id })) },
      },
      select: { id: true, slug: true },
    });
    revalidatePath("/", "layout");
    return { ok: true, id: post.id, slug: post.slug };
  } catch (error) {
    console.error("Saving article failed:", error);
    return { ok: false, error: "Something went wrong while saving. Please try again." };
  }
}

export async function updatePost(
  id: string,
  input: unknown,
): Promise<SavePostResult> {
  const user = await requireUser();

  const existing = await db.post.findUnique({
    where: { id },
    select: { id: true, slug: true, status: true, authorId: true },
  });
  if (!existing) return { ok: false, error: "Article not found." };
  if (
    !can(user, "post:update", {
      ownerId: existing.authorId,
      status: existing.status,
    })
  ) {
    return { ok: false, error: "You can't edit this article." };
  }

  const result = parseInput(input);
  if (result.error !== undefined) return { ok: false, error: result.error };
  const { data } = result;

  // A blank URL keeps the current one, so published links never break by accident
  let slug = existing.slug;
  if (data.slug && data.slug !== existing.slug) {
    if (await isSlugTaken(data.slug, id)) {
      return { ok: false, error: "That URL is already used by another article." };
    }
    slug = data.slug;
  }

  const relations = await resolveRelations(data.categoryId, data.tagIds);
  const contentText = extractPlainText(data.content);

  try {
    const post = await db.post.update({
      where: { id },
      data: {
        title: data.title,
        slug,
        excerpt: data.excerpt || null,
        content: data.content as unknown as Prisma.InputJsonValue,
        contentText,
        readingTime: calculateReadingTime(contentText),
        ...(can(user, "post:publish") ? { featured: data.featured } : {}),
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        categoryId: relations.categoryId,
        tags: { set: relations.tagIds.map((tagId) => ({ id: tagId })) },
      },
      select: { id: true, slug: true },
    });
    revalidatePath("/", "layout");
    return { ok: true, id: post.id, slug: post.slug };
  } catch (error) {
    console.error("Saving article failed:", error);
    return { ok: false, error: "Something went wrong while saving. Please try again." };
  }
}