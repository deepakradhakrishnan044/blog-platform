import { db } from "@/lib/db";

export async function getCategoriesForAdmin() {
  const categories = await db.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { posts: true } },
    },
    orderBy: { name: "asc" },
  });
  return categories.map(({ _count, ...category }) => ({
    ...category,
    postCount: _count.posts,
  }));
}

export async function getTagsForAdmin() {
  const tags = await db.tag.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { posts: true } },
    },
    orderBy: { name: "asc" },
  });
  return tags.map(({ _count, ...tag }) => ({
    ...tag,
    description: null as string | null,
    postCount: _count.posts,
  }));
}