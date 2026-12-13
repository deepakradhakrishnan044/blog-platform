import type { Prisma } from "@/generated/prisma/client";
import { PostStatus } from "@/generated/prisma/enums";
import type { Actor } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

export const DASHBOARD_PAGE_SIZE = 15;

/** Returns a valid status from a URL parameter, or undefined. */
export function parsePostStatus(value: string | undefined): PostStatus | undefined {
  return Object.values(PostStatus).find((status) => status === value);
}

export type DashboardPostParams = {
  q?: string;
  status?: PostStatus;
  categoryId?: string;
  page?: number;
};

export async function getDashboardPosts(
  actor: Actor,
  params: DashboardPostParams,
) {
  const page = params.page && params.page > 0 ? Math.floor(params.page) : 1;
  const term = params.q?.trim();

  const where: Prisma.PostWhereInput = {
    // Authors only ever see their own articles
    ...(actor.role === "AUTHOR" ? { authorId: actor.id } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(term ? { title: { contains: term, mode: "insensitive" } } : {}),
  };

  const [posts, total] = await Promise.all([
    db.post.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * DASHBOARD_PAGE_SIZE,
      take: DASHBOARD_PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        featured: true,
        viewCount: true,
        publishedAt: true,
        scheduledAt: true,
        updatedAt: true,
        authorId: true,
        author: { select: { name: true } },
        category: { select: { name: true } },
      },
    }),
    db.post.count({ where }),
  ]);

  return {
    posts,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / DASHBOARD_PAGE_SIZE)),
  };
}

export async function getCategoryOptions() {
  return db.category.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}   