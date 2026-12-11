import Link from "next/link";
import { Search } from "lucide-react";
import { PaginationNav } from "@/components/public/pagination-nav";
import { PostCard } from "@/components/public/post-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PostCard as PostCardData } from "@/data/posts";

type Props = {
  heading: string;
  eyebrow?: string;
  description?: string | null;
  posts: PostCardData[];
  total: number;
  page: number;
  totalPages: number;
  basePath: string;
  q?: string;
  showSearch?: boolean;
};

export function PostListView({
  heading,
  eyebrow,
  description,
  posts,
  total,
  page,
  totalPages,
  basePath,
  q,
  showSearch = false,
}: Props) {
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-6 py-12">
      <header className="max-w-2xl space-y-3">
        {eyebrow && (
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-4xl font-semibold tracking-tight md:text-5xl">
          {heading}
        </h1>
        {description && (
          <p className="text-lg text-muted-foreground">{description}</p>
        )}
      </header>

      {showSearch && (
        <form
          action={basePath}
          role="search"
          className="flex max-w-xl gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search articles"
              aria-label="Search articles"
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
        </form>
      )}

      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? "article" : "articles"}
        {q && <> matching &ldquo;{q}&rdquo;</>}
      </p>

      {posts.length > 0 ? (
        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <div
              key={post.id}
              className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <PostCard post={post} />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed px-6 py-16 text-center">
          <p className="font-serif text-2xl font-semibold">
            {q ? "No articles found" : "Nothing here yet"}
          </p>
          <p className="mt-2 text-muted-foreground">
            {q
              ? <>Nothing matches &ldquo;{q}&rdquo;. Try a different search.</>
              : "Check back soon for new articles."}
          </p>
          <Link
            href="/blog"
            className="mt-4 inline-block text-sm underline underline-offset-4 hover:text-primary"
          >
            Browse all articles
          </Link>
        </div>
      )}

      <PaginationNav
        basePath={basePath}
        page={page}
        totalPages={totalPages}
        q={q}
      />
    </main>
  );
}
