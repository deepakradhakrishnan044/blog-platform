import type { Prisma } from "@/generated/prisma/client";
import type { PostStatus } from "@/generated/prisma/enums";
import type { Actor } from "@/lib/auth/permissions";
import { db } from "@/lib/db";

/** Dashboard numbers. Authors only see their own articles and uploads. */
export async function getDashboardStats(actor: Actor) {
  const ownOnly = actor.role === "AUTHOR";
  const postWhere: Prisma.PostWhereInput = ownOnly ? { authorId: actor.id } : {};

  const [grouped, views, recent, top, categories, tags, media, users] =
    await Promise.all([
      db.post.groupBy({
        by: ["status"],
        where: postWhere,
        _count: { _all: true },
      }),
      db.post.aggregate({ where: postWhere, _sum: { viewCount: true } }),
      db.post.findMany({
        where: postWhere,
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
          author: { select: { name: true } },
        },
      }),
      db.post.findMany({
        where: { ...postWhere, status: "PUBLISHED" },
        orderBy: { viewCount: "desc" },
        take: 5,
        select: { id: true, title: true, slug: true, viewCount: true },
      }),
      db.category.count(),
      db.tag.count(),
      db.mediaAsset.count({
        where: ownOnly ? { uploadedById: actor.id } : {},
      }),
      actor.role === "ADMIN" ? db.user.count() : Promise.resolve(null),
    ]);

  const byStatus: Record<PostStatus, number> = {
    DRAFT: 0,
    IN_REVIEW: 0,
    SCHEDULED: 0,
    PUBLISHED: 0,
    ARCHIVED: 0,
  };
  for (const row of grouped) byStatus[row.status] = row._count._all;

  const totalPosts = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  return {
    ownOnly,
    byStatus,
    totalPosts,
    totalViews: views._sum.viewCount ?? 0,
    recent,
    top,
    categories,
    tags,
    media,
    users,
  };
}