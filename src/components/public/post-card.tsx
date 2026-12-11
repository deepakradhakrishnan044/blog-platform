import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import type { PostCard as PostCardData } from "@/data/posts";
import { cn } from "@/lib/utils";

type Variant = "default" | "hero" | "compact";

function PostMeta({ post }: { post: PostCardData }) {
  return (
    <p className="text-xs text-muted-foreground">
      {post.author.name ?? "Staff"}
      {post.publishedAt && <> · {format(post.publishedAt, "MMM d, yyyy")}</>}
      <> · {post.readingTime} min read</>
    </p>
  );
}

function CardImage({
  post,
  className,
  sizes,
}: {
  post: PostCardData;
  className?: string;
  sizes: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[16/10] overflow-hidden rounded-xl bg-muted",
        className,
      )}
    >
      {post.featuredImage ? (
        <Image
          src={post.featuredImage.url}
          alt={post.featuredImage.altText ?? post.title}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-muted-foreground/10">
          <span className="font-serif text-6xl text-muted-foreground/40">
            {(post.category?.name ?? post.title).charAt(0)}
          </span>
        </div>
      )}
    </div>
  );
}

export function PostCard({
  post,
  variant = "default",
  index,
}: {
  post: PostCardData;
  variant?: Variant;
  index?: number;
}) {
  const href = `/blog/${post.slug}`;

  if (variant === "compact") {
    return (
      <Link href={href} className="group flex gap-4">
        <span className="font-serif text-3xl leading-none text-muted-foreground/40">
          {String((index ?? 0) + 1).padStart(2, "0")}
        </span>
        <div className="space-y-1">
          <h3 className="font-serif text-base font-semibold leading-snug transition-colors group-hover:text-primary/70">
            {post.title}
          </h3>
          <PostMeta post={post} />
        </div>
      </Link>
    );
  }

  if (variant === "hero") {
    return (
      <Link
        href={href}
        className="group grid items-center gap-8 md:grid-cols-2"
      >
        <CardImage
          post={post}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-[4/3]"
        />
        <div className="space-y-4">
          {post.category && (
            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              {post.category.name}
            </span>
          )}
          <h2 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            {post.title}
          </h2>
          {post.excerpt && (
            <p className="text-lg text-muted-foreground">{post.excerpt}</p>
          )}
          <PostMeta post={post} />
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} className="group flex flex-col gap-4">
      <CardImage
        post={post}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      />
      <div className="space-y-2">
        {post.category && (
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            {post.category.name}
          </span>
        )}
        <h3 className="font-serif text-xl font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary/70">
          {post.title}
        </h3>
        {post.excerpt && (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {post.excerpt}
          </p>
        )}
        <PostMeta post={post} />
      </div>
    </Link>
  );
}