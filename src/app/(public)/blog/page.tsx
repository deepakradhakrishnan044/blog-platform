import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostListView } from "@/components/public/post-list-view";
import { getPublishedPosts } from "@/data/posts";

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `Search: ${q.slice(0, 60)}` : "All articles",
    description: "Browse every article, newest first.",
    // Search result pages shouldn't be indexed
    robots: q ? { index: false, follow: true } : undefined,
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { q: rawQuery, page } = await searchParams;
  const q = rawQuery?.trim().slice(0, 100) || undefined;

  const result = await getPublishedPosts({ page: Number(page) || 1, q });
  if (result.total > 0 && result.page > result.totalPages) notFound();

  return (
    <PostListView
      heading={q ? "Search results" : "All articles"}
      eyebrow="The archive"
      description={q ? null : "Everything we've published, newest first."}
      posts={result.posts}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      basePath="/blog"
      q={q}
      showSearch
    />
  );
}