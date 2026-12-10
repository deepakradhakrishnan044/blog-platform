import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export const PAGE_SIZE = 9;

function publishedWhere(): Prisma.PostWhereInput {
  return { status: "PUBLISHED", publishedAt: { lte: new Date() } };
}

export const postCardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  publishedAt: true,
  readingTime: true,
  featured: true,
  featuredImage: {
    select: { url: true, width: true, height: true, altText: true },
  },
  category: { select: { name: true, slug: true } },
  author: { select: { name: true, image: true } },
} satisfies Prisma.PostSelect;

export type PostCard = Prisma.PostGetPayload<{ select: typeof postCardSelect }>;

export async function getFeaturedPosts(limit = 3): Promise<PostCard[]> {
  return db.post.findMany({
    where: { ...publishedWhere(), featured: true },
    select: postCardSelect,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
}

export async function getLatestPosts(
  limit = 6,
  excludeIds: string[] = [],
): Promise<PostCard[]> {
  return db.post.findMany({
    where: { ...publishedWhere(), id: { notIn: excludeIds } },
    select: postCardSelect,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
}

export async function getPopularPosts(limit = 5): Promise<PostCard[]> {
  return db.post.findMany({
    where: publishedWhere(),
    select: postCardSelect,
    orderBy: [{ viewCount: "desc" }, { publishedAt: "desc" }],
    take: limit,
  });
}

export type PostListParams = {
  page?: number;
  q?: string;
  categorySlug?: string;
  tagSlug?: string;
};

export async function getPublishedPosts({
  page = 1,
  q,
  categorySlug,
  tagSlug,
}: PostListParams) {
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const term = q?.trim();

  const where: Prisma.PostWhereInput = {
    ...publishedWhere(),
    ...(categorySlug ? { category: { slug: categorySlug } } : {}),
    ...(tagSlug ? { tags: { some: { slug: tagSlug } } } : {}),
    ...(term
      ? {
          OR: [
            { title: { contains: term, mode: "insensitive" } },
            { excerpt: { contains: term, mode: "insensitive" } },
            { contentText: { contains: term, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [posts, total] = await Promise.all([
    db.post.findMany({
      where,
      select: postCardSelect,
      orderBy: { publishedAt: "desc" },
      skip: (safePage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.post.count({ where }),
  ]);

  return {
    posts,
    total,
    page: safePage,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getPostBySlug(slug: string) {
  return db.post.findFirst({
    where: { slug, ...publishedWhere() },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      readingTime: true,
      viewCount: true,
      seoTitle: true,
      seoDescription: true,
      publishedAt: true,
      updatedAt: true,
      categoryId: true,
      featuredImage: {
        select: { url: true, width: true, height: true, altText: true },
      },
      category: { select: { name: true, slug: true } },
      author: { select: { name: true, image: true, bio: true } },
      tags: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function getRelatedPosts(
  post: { id: string; categoryId: string | null; tagIds: string[] },
  limit = 3,
): Promise<PostCard[]> {
  const matchers: Prisma.PostWhereInput[] = [];
  if (post.categoryId) matchers.push({ categoryId: post.categoryId });
  if (post.tagIds.length > 0) {
    matchers.push({ tags: { some: { id: { in: post.tagIds } } } });
  }
  if (matchers.length === 0) return [];

  return db.post.findMany({
    where: { ...publishedWhere(), id: { not: post.id }, OR: matchers },
    select: postCardSelect,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
}

export async function getCategoriesWithCounts() {
  const categories = await db.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { posts: { where: publishedWhere() } } },
    },
    orderBy: { name: "asc" },
  });
  return categories.map(({ _count, ...category }) => ({
    ...category,
    postCount: _count.posts,
  }));
}

export async function getTagsWithCounts() {
  const tags = await db.tag.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { posts: { where: publishedWhere() } } },
    },
    orderBy: { name: "asc" },
  });
  return tags.map(({ _count, ...tag }) => ({ ...tag, postCount: _count.posts }));
}

export async function getCategoryBySlug(slug: string) {
  return db.category.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, description: true },
  });
}

export async function getTagBySlug(slug: string) {
  return db.tag.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true },
  });
}
