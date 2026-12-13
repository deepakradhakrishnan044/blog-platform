import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, ExternalLink, Plus, Star } from "lucide-react";
import { PostFilters } from "@/components/dashboard/post-filters";
import { PostRowActions } from "@/components/dashboard/post-row-actions";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getCategoryOptions,
  getDashboardPosts,
  parsePostStatus,
} from "@/data/dashboard-posts";
import { requireUser } from "@/lib/auth/session";
import { getRowPermissions } from "@/lib/post-workflow";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Articles" };

type Props = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    category?: string;
    page?: string;
  }>;
};

type RowPost = Awaited<ReturnType<typeof getDashboardPosts>>["posts"][number];

function dateLabel(post: RowPost) {
  if (post.status === "SCHEDULED" && post.scheduledAt) {
    return `Scheduled ${format(post.scheduledAt, "MMM d, yyyy")}`;
  }
  if (post.status === "PUBLISHED" && post.publishedAt) {
    return format(post.publishedAt, "MMM d, yyyy");
  }
  return `Updated ${format(post.updatedAt, "MMM d, yyyy")}`;
}

export default async function PostsPage({ searchParams }: Props) {
  const user = await requireUser();
  const { q, status, category, page } = await searchParams;

  const [result, categories] = await Promise.all([
    getDashboardPosts(user, {
      q,
      status: parsePostStatus(status),
      categoryId: category || undefined,
      page: Number(page) || 1,
    }),
    getCategoryOptions(),
  ]);
  if (result.total > 0 && result.page > result.totalPages) notFound();

  const hasFilters = Boolean(q || status || category);

  function pageHref(target: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (category) params.set("category", category);
    if (target > 1) params.set("page", String(target));
    const qs = params.toString();
    return qs ? `/dashboard/posts?${qs}` : "/dashboard/posts";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            Articles
          </h1>
          <p className="text-muted-foreground">
            {result.total} {result.total === 1 ? "article" : "articles"}
            {user.role === "AUTHOR" && " written by you"}
          </p>
        </div>
        <Link href="/dashboard/posts/new" className={cn(buttonVariants())}>
          <Plus className="mr-2 size-4" />
          New article
        </Link>
      </div>

      <PostFilters
        key={`${q ?? ""}|${status ?? ""}|${category ?? ""}`}
        initial={{ q: q ?? "", status: status ?? "", category: category ?? "" }}
        categories={categories}
      />

      {result.posts.length > 0 ? (
        <div className="rounded-xl border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">Author</TableHead>
                <TableHead className="hidden lg:table-cell">Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead className="hidden text-right lg:table-cell">
                  Views
                </TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.posts.map((post) => {
                const permissions = getRowPermissions(user, post);
                return (
                  <TableRow key={post.id}>
                    <TableCell className="max-w-xs">
                      <div className="flex items-center gap-2">
                        {permissions.canEdit ? (
                          <Link
                            href={`/dashboard/posts/${post.id}/edit`}
                            className="truncate font-medium hover:underline"
                          >
                            {post.title}
                          </Link>
                        ) : (
                          <span className="truncate font-medium">
                            {post.title}
                          </span>
                        )}
                        {post.featured && (
                          <Star
                            className="size-3.5 shrink-0 fill-amber-400 text-amber-400"
                            aria-label="Featured"
                          />
                        )}
                        {post.status === "PUBLISHED" && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            aria-label="View on site"
                            className="shrink-0 text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="size-3.5" />
                          </Link>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {post.author.name ?? "Staff"}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {post.category?.name ?? (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={post.status} />
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                      {dateLabel(post)}
                    </TableCell>
                    <TableCell className="hidden text-right lg:table-cell">
                      {post.viewCount.toLocaleString("en-US")}
                    </TableCell>
                    <TableCell>
                      <PostRowActions
                        post={{
                          id: post.id,
                          title: post.title,
                          featured: post.featured,
                        }}
                        actions={permissions.actions}
                        canEdit={permissions.canEdit}
                        canDelete={permissions.canDelete}
                        canFeature={permissions.canFeature}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed bg-background px-6 py-16 text-center">
          <p className="font-serif text-xl font-semibold">
            {hasFilters ? "No articles match your filters" : "No articles yet"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasFilters
              ? "Try a different search or clear the filters."
              : "Create your first article to get started."}
          </p>
          {!hasFilters && (
            <Link
              href="/dashboard/posts/new"
              className={cn(buttonVariants(), "mt-5")}
            >
              <Plus className="mr-2 size-4" />
              New article
            </Link>
          )}
        </div>
      )}

      {result.totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between text-sm"
        >
          <span className="text-muted-foreground">
            Page {result.page} of {result.totalPages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 ? (
              <Link
                href={pageHref(result.page - 1)}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <ChevronLeft className="mr-1 size-4" />
                Previous
              </Link>
            ) : null}
            {result.page < result.totalPages ? (
              <Link
                href={pageHref(result.page + 1)}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Next
                <ChevronRight className="ml-1 size-4" />
              </Link>
            ) : null}
          </div>
        </nav>
      )}
    </div>
  );
}