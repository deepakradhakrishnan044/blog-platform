import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { PostCard } from "@/components/public/post-card";
import { ViewTracker } from "@/components/public/view-tracker";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getPostBySlug, getRelatedPosts } from "@/data/posts";
import { siteConfig } from "@/lib/site";
import { renderContentHtml } from "@/lib/tiptap";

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

  const html = renderContentHtml(post.content);
  const related = await getRelatedPosts({
    id: post.id,
    categoryId: post.categoryId,
    tagIds: post.tags.map((tag) => tag.id),
  });

  const authorName = post.author.name ?? "Staff";
  const initial = authorName.charAt(0).toUpperCase();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    image: post.featuredImage?.url,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": "Person", name: authorName },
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

      <article>
        <header className="mx-auto max-w-3xl space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both">
          {post.category && (
            <Link
              href={`/category/${post.category.slug}`}
              className="text-xs font-medium uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              {post.category.name}
            </Link>
          )}
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="text-xl text-muted-foreground">{post.excerpt}</p>
          )}
          <div className="flex items-center gap-3 pt-2">
            <Avatar>
              {post.author.image && (
                <AvatarImage src={post.author.image} alt={authorName} />
              )}
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <div className="text-sm">
              <p className="font-medium">{authorName}</p>
              <p className="text-muted-foreground">
                {post.publishedAt && format(post.publishedAt, "MMMM d, yyyy")}
                {" · "}
                {post.readingTime} min read
              </p>
            </div>
          </div>
        </header>

        {post.featuredImage && (
          <div className="relative my-10 aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
            <Image
              src={post.featuredImage.url}
              alt={post.featuredImage.altText ?? post.title}
              fill
              priority
              sizes="(min-width: 1024px) 896px, 100vw"
              className="object-cover"
            />
          </div>
        )}

        <div
          className="prose prose-lg prose-neutral mx-auto mt-10 max-w-2xl dark:prose-invert prose-headings:font-serif prose-headings:tracking-tight prose-a:underline-offset-4 prose-img:rounded-xl"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {post.tags.length > 0 && (
          <ul className="mx-auto mt-12 flex max-w-2xl flex-wrap gap-2">
            {post.tags.map((tag) => (
              <li key={tag.id}>
                <Link
                  href={`/tag/${tag.slug}`}
                  className="inline-block rounded-full border px-3 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  #{tag.name}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <aside className="mx-auto mt-12 flex max-w-2xl gap-4 rounded-xl border bg-muted/30 p-6">
          <Avatar className="size-12">
            {post.author.image && (
              <AvatarImage src={post.author.image} alt={authorName} />
            )}
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Written by
            </p>
            <p className="font-serif text-lg font-semibold">{authorName}</p>
            {post.author.bio && (
              <p className="text-sm text-muted-foreground">{post.author.bio}</p>
            )}
          </div>
        </aside>
      </article>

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