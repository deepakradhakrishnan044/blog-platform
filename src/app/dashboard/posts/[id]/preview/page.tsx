import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { ArticleView } from "@/components/public/article-view";
import { getPostForPreview } from "@/data/post-editor";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

export default async function PreviewPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();

  const post = await getPostForPreview(id);
  if (!post) notFound();

  // Whoever can edit or publish an article may preview it
  const resource = { ownerId: post.authorId, status: post.status };
  if (!can(user, "post:update", resource) && !can(user, "post:publish", resource)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">Preview</span>
          <StatusBadge status={post.status} />
          <span className="hidden text-sm text-muted-foreground sm:inline">
            Only people with dashboard access can see this page.
          </span>
        </div>
        <Link
          href={`/dashboard/posts/${post.id}/edit`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to editor
        </Link>
      </div>

      <div className="mx-auto max-w-4xl rounded-xl border bg-background px-6 py-12">
        <ArticleView post={post} />
      </div>
    </div>
  );
}