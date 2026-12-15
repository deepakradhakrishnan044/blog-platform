import { db } from "@/lib/db";

export async function getEditorOptions() {
  const [categories, tags] = await Promise.all([
    db.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.tag.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { categories, tags };
}

export async function getPostForEdit(id: string) {
  return db.post.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      status: true,
      featured: true,
      seoTitle: true,
      seoDescription: true,
      categoryId: true,
      authorId: true,
      publishedAt: true,
      scheduledAt: true,
      tags: { select: { id: true } },
    },
  });
}

/** Any article, regardless of status. Callers must check permissions. */
export async function getPostForPreview(id: string) {
  return db.post.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      excerpt: true,
      content: true,
      status: true,
      readingTime: true,
      publishedAt: true,
      authorId: true,
      featuredImage: {
        select: { url: true, width: true, height: true, altText: true },
      },
      category: { select: { name: true, slug: true } },
      author: { select: { name: true, image: true, bio: true } },
      tags: { select: { id: true, name: true, slug: true } },
    },
  });
}