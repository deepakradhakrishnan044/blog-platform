import type { Metadata } from "next";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Plus } from "lucide-react";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { getDashboardStats } from "@/data/dashboard";
import { requireUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border bg-background p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-serif text-3xl font-semibold tracking-tight">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const stats = await getDashboardStats(user);
  const scope = stats.ownOnly ? "your" : "all";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            Welcome back, {user.name ?? user.email}
          </h1>
          <p className="text-muted-foreground">
            Here&apos;s how {scope} content is doing.
          </p>
        </div>
        <Link href="/dashboard/posts/new" className={cn(buttonVariants())}>
          <Plus className="mr-2 size-4" />
          New article
        </Link>
      </div>

      <section
        aria-label="Statistics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          label="Total views"
          value={stats.totalViews.toLocaleString("en-US")}
          hint={`Across ${scope} articles`}
        />
        <StatCard
          label="Published"
          value={stats.byStatus.PUBLISHED}
          hint={`of ${stats.totalPosts} articles`}
        />
        <StatCard label="Drafts" value={stats.byStatus.DRAFT} />
        <StatCard
          label={stats.ownOnly ? "In review" : "Awaiting review"}
          value={stats.byStatus.IN_REVIEW}
        />
        <StatCard label="Scheduled" value={stats.byStatus.SCHEDULED} />
        <StatCard label="Archived" value={stats.byStatus.ARCHIVED} />
        <StatCard
          label="Categories / tags"
          value={`${stats.categories} / ${stats.tags}`}
        />
        {stats.users !== null ? (
          <StatCard
            label="Users"
            value={stats.users}
            hint={`${stats.media} media files`}
          />
        ) : (
          <StatCard label="Your media files" value={stats.media} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-background">
          <h2 className="border-b px-5 py-4 font-serif text-lg font-semibold">
            Recent activity
          </h2>
          {stats.recent.length > 0 ? (
            <ul className="divide-y">
              {stats.recent.map((post) => (
                <li key={post.id}>
                  <Link
                    href={`/dashboard/posts/${post.id}/edit`}
                    className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {post.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {post.author.name ?? "Staff"} · updated{" "}
                        {formatDistanceToNow(post.updatedAt, {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                    <StatusBadge status={post.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No articles yet. Create your first one.
            </p>
          )}
        </section>

        <section className="rounded-xl border bg-background">
          <h2 className="border-b px-5 py-4 font-serif text-lg font-semibold">
            Top articles
          </h2>
          {stats.top.length > 0 ? (
            <ol className="divide-y">
              {stats.top.map((post, i) => (
                <li key={post.id}>
                  <Link
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                  >
                    <span className="font-serif text-xl text-muted-foreground/50">
                      {i + 1}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-sm font-medium">
                      {post.title}
                    </p>
                    <span className="text-sm text-muted-foreground">
                      {post.viewCount.toLocaleString("en-US")} views
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              Published articles will be ranked here.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}