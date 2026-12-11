import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostListView } from "@/components/public/post-list-view";
import { getPublishedPosts, getTagBySlug } from "@/data/posts";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTagBySlug(slug);
  if (!tag) return {};
  return {
    title: `#${tag.name}`,
    description: `Articles tagged ${tag.name}.`,
  };
}

export default async function TagPage({ params, searchParams }: Props) {
  const [{ slug }, { page }] = await Promise.all([params, searchParams]);

  const tag = await getTagBySlug(slug);
  if (!tag) notFound();

  const result = await getPublishedPosts({
    page: Number(page) || 1,
    tagSlug: slug,
  });
  if (result.total > 0 && result.page > result.totalPages) notFound();

  return (
    <PostListView
      heading={`#${tag.name}`}
      eyebrow="Tag"
      posts={result.posts}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      basePath={`/tag/${tag.slug}`}
    />
  );
}