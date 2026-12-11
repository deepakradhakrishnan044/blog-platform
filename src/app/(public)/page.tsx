import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PostCard } from "@/components/public/post-card";
import {
  getCategoriesWithCounts,
  getFeaturedPosts,
  getLatestPosts,
  getPopularPosts,
} from "@/data/posts";
import { siteConfig } from "@/lib/site";

export const revalidate = 60; // regenerate at most once a minute

export const metadata: Metadata = {
  title: { absolute: siteConfig.name },
  description: siteConfig.description,
};

export default async function HomePage() {
  const [featured, popular, categories] = await Promise.all([
    getFeaturedPosts(3),
    getPopularPosts(5),
    getCategoriesWithCounts(),
  ]);
  const latest = await getLatestPosts(
    featured.length > 0 ? 6 : 7,
    featured.map((p) => p.id),
  );

  const hero = featured[0] ?? latest[0];
  const secondary = featured.slice(1);
  const latestList = featured.length > 0 ? latest : latest.slice(1);

  if (!hero) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-32 text-center">
        <h1 className="font-serif text-4xl font-semibold">
          Nothing published yet
        </h1>
        <p className="mt-3 text-muted-foreground">
          New articles will appear here soon.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-20 px-6 py-12">
      <h1 className="sr-only">{siteConfig.name}: latest articles</h1>

      <section className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both">
        <PostCard post={hero} variant="hero" />
      </section>

      {secondary.length > 0 && (
        <section aria-labelledby="featured-heading" className="space-y-8">
          <h2
            id="featured-heading"
            className="font-serif text-2xl font-semibold tracking-tight"
          >
            Featured
          </h2>
          <div className="grid gap-10 sm:grid-cols-2">
            {secondary.map((post, i) => (
              <div
                key={post.id}
                className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <PostCard post={post} />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-16 lg:grid-cols-3">
        <section
          aria-labelledby="latest-heading"
          className="space-y-8 lg:col-span-2"
        >
          <div className="flex items-end justify-between">
            <h2
              id="latest-heading"
              className="font-serif text-2xl font-semibold tracking-tight"
            >
              Latest articles
            </h2>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              View all <ArrowRight className="size-4" />
            </Link>
          </div>
          {latestList.length > 0 ? (
            <div className="grid gap-10 sm:grid-cols-2">
              {latestList.map((post, i) => (
                <div
                  key={post.id}
                  className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <PostCard post={post} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No more articles yet.</p>
          )}
        </section>

        <aside className="space-y-12">
          <section aria-labelledby="popular-heading" className="space-y-6">
            <h2
              id="popular-heading"
              className="font-serif text-2xl font-semibold tracking-tight"
            >
              Popular
            </h2>
            <div className="space-y-6">
              {popular.map((post, i) => (
                <PostCard key={post.id} post={post} variant="compact" index={i} />
              ))}
            </div>
          </section>

          <section aria-labelledby="categories-heading" className="space-y-4">
            <h2
              id="categories-heading"
              className="font-serif text-2xl font-semibold tracking-tight"
            >
              Categories
            </h2>
            <ul className="divide-y rounded-xl border">
              {categories
                .filter((c) => c.postCount > 0)
                .map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/category/${c.slug}`}
                      className="flex items-center justify-between px-4 py-3 text-sm transition-colors hover:bg-muted/50"
                    >
                      <span>{c.name}</span>
                      <span className="text-muted-foreground">
                        {c.postCount}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}