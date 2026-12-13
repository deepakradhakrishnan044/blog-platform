"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { canRunAction } from "@/lib/post-workflow";

export type PostActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const statusSchema = z.object({
  id: z.string().min(1).max(64),
  action: z.enum(["submit", "publish", "schedule", "draft", "archive"]),
  scheduledAt: z.string().datetime().optional(),
});

const messages = {
  submit: "Submitted for review.",
  publish: "Article published.",
  schedule: "Article scheduled.",
  draft: "Moved to drafts.",
  archive: "Article archived.",
} as const;

/** Public pages, category/tag pages and the dashboard all need a refresh. */
function refreshSite() {
  revalidatePath("/", "layout");
}

export async function changePostStatus(
  input: unknown,
): Promise<PostActionResult> {
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { id, action, scheduledAt } = parsed.data;

  const user = await requireUser();
  const post = await db.post.findUnique({
    where: { id },
    select: { id: true, status: true, authorId: true, publishedAt: true },
  });
  if (!post) return { ok: false, error: "Article not found." };
  if (!canRunAction(user, action, post)) {
    return { ok: false, error: "You can't do that to this article." };
  }

  const now = new Date();
  let data: Prisma.PostUpdateInput;

  switch (action) {
    case "submit":
      data = { status: "IN_REVIEW" };
      break;
    case "publish":
      data = {
        status: "PUBLISHED",
        publishedAt: post.publishedAt ?? now,
        scheduledAt: null,
      };
      break;
    case "schedule": {
      const when = scheduledAt ? new Date(scheduledAt) : null;
      if (!when || when.getTime() < now.getTime() + 60_000) {
        return {
          ok: false,
          error: "Choose a time at least a minute in the future.",
        };
      }
      data = { status: "SCHEDULED", scheduledAt: when };
      break;
    }
    case "draft":
      data = { status: "DRAFT", scheduledAt: null };
      break;
    case "archive":
      data = { status: "ARCHIVED", scheduledAt: null };
      break;
  }

  try {
    await db.post.update({ where: { id }, data });
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }

  refreshSite();
  return { ok: true, message: messages[action] };
}

export async function setPostFeatured(
  id: string,
  featured: boolean,
): Promise<PostActionResult> {
  const user = await requireUser();
  if (!can(user, "post:publish")) {
    return { ok: false, error: "You can't do that." };
  }
  try {
    await db.post.update({ where: { id }, data: { featured } });
  } catch {
    return { ok: false, error: "Article not found." };
  }
  refreshSite();
  return {
    ok: true,
    message: featured ? "Marked as featured." : "Removed from featured.",
  };
}

export async function deletePost(id: string): Promise<PostActionResult> {
  const user = await requireUser();
  const post = await db.post.findUnique({
    where: { id },
    select: { status: true, authorId: true },
  });
  if (!post) return { ok: false, error: "Article not found." };
  if (!can(user, "post:delete", { ownerId: post.authorId, status: post.status })) {
    return { ok: false, error: "You can't delete this article." };
  }
  try {
    await db.post.delete({ where: { id } });
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  refreshSite();
  return { ok: true, message: "Article deleted." };
}