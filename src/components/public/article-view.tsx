import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { renderContentHtml } from "@/lib/tiptap";

export type ArticleViewPost = {
  title: string;
  excerpt: string | null;
  content: unknown;
  readingTime: number;
  publishedAt: Date | null;
  featuredImage: {
    url: string;
    width: number | null;
    height: number | null;
    altText: string | null;
  } | null;
  category: { name: string; slug: string } | null;
  author: { name: string | null; image: string | null; bio: string | null };
  tags: { id: string; name: string; slug: string }[];
};

/** The article itself: used by the public page and the dashboard preview. */
export function ArticleView({ post }: { post: ArticleViewPost }) {
  const html = renderContentHtml(post.content);
  const authorName = post.author.name ?? "Staff";
  const initial = authorName.charAt(0).toUpperCase();

  return (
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
              {post.publishedAt
                ? format(post.publishedAt, "MMMM d, yyyy")
                : "Not published yet"}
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
  );
}