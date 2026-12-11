import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostListView } from "@/components/public/post-list-view";
import { getCategoryBySlug, getPublishedPosts } from "@/data/posts";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};
  return {
    title: category.name,
    description: category.description ?? `Articles in ${category.name}.`,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);

  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const result = await getPublishedPosts({
    page: Number(page) || 1,
    categorySlug: slug,
  });
  if (result.total > 0 && result.page > result.totalPages) notFound();

  return (
    <PostListView
      heading={category.name}
      eyebrow="Category"
      description={category.description}
      posts={result.posts}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      basePath={`/category/${category.slug}`}
    />
  );
}