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
      tags: { select: { id: true } },
    },
  });
}