import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/public/article-view";
import { PostCard } from "@/components/public/post-card";
import { ViewTracker } from "@/components/public/view-tracker";
import { getPostBySlug, getRelatedPosts } from "@/data/posts";
import { siteConfig } from "@/lib/site";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

// Metadata and the page share one database query per request
const getPost = cache(getPostBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};

  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt ?? undefined;
  const images = post.featuredImage
    ? [{ url: post.featuredImage.url, alt: post.featuredImage.altText ?? post.title }]
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: post.author.name ? [post.author.name] : undefined,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      images: images?.map((image) => image.url),
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const related = await getRelatedPosts({
    id: post.id,
    categoryId: post.categoryId,
    tagIds: post.tags.map((tag) => tag.id),
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    image: post.featuredImage?.url,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": "Person", name: post.author.name ?? siteConfig.name },
    mainEntityOfPage: `${siteConfig.url}/blog/${post.slug}`,
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ViewTracker slug={post.slug} />

      <ArticleView post={post} />

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-24 space-y-8">
          <h2
            id="related-heading"
            className="font-serif text-2xl font-semibold tracking-tight"
          >
            Keep reading
          </h2>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}