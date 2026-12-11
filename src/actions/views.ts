"use server";

import { db } from "@/lib/db";

/** Adds one view to a published post. Does nothing for unknown or unpublished slugs. */
export async function recordView(slug: string): Promise<void> {
  if (typeof slug !== "string" || slug.length === 0 || slug.length > 200) {
    return;
  }
  try {
    await db.post.updateMany({
      where: { slug, status: "PUBLISHED", publishedAt: { lte: new Date() } },
      data: { viewCount: { increment: 1 } },
    });
  } catch {
    // View counting must never break the page
  }
}