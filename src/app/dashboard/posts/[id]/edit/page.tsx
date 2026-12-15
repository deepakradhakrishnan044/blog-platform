import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Eye } from "lucide-react";
import { PostForm } from "@/components/dashboard/post-form";
import { PostWorkflowButtons } from "@/components/dashboard/post-workflow-buttons";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { getEditorOptions, getPostForEdit } from "@/data/post-editor";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getRowPermissions } from "@/lib/post-workflow";
import type { PostFormValues } from "@/lib/validations/post";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit article" };

type Props = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();

  const post = await getPostForEdit(id);
  if (!post) notFound();

  const permissions = getRowPermissions(user, post);
  // Hide articles the user may not edit, instead of revealing they exist
  if (!permissions.canEdit) notFound();

  const { categories, tags } = await getEditorOptions();

  const content =
    post.content && typeof post.content === "object" && !Array.isArray(post.content)
      ? (post.content as Record<string, unknown>)
      : { type: "doc", content: [{ type: "paragraph" }] };

  const defaultValues: PostFormValues = {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    content,
    categoryId: post.categoryId ?? "",
    tagIds: post.tags.map((tag) => tag.id),
    featured: post.featured,
    seoTitle: post.seoTitle ?? "",
    seoDescription: post.seoDescription ?? "",
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">Status</span>
            <StatusBadge status={post.status} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/posts/${post.id}/preview`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <Eye className="mr-2 size-4" />
              Preview
            </Link>
            {post.status === "PUBLISHED" && (
              <Link
                href={`/blog/${post.slug}`}
                target="_blank"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <ExternalLink className="mr-2 size-4" />
                View on site
              </Link>
            )}
            <PostWorkflowButtons
              postId={post.id}
              actions={permissions.actions}
              scheduledAtIso={
                post.status === "SCHEDULED" && post.scheduledAt
                  ? post.scheduledAt.toISOString()
                  : undefined
              }
            />
          </div>
        </div>
        <p className="px-1 text-xs text-muted-foreground">
          Save your changes before changing the status. Status changes don&apos;t
          save the editor.
        </p>
      </div>

      <PostForm
        mode="edit"
        postId={post.id}
        defaultValues={defaultValues}
        categories={categories}
        tags={tags}
        canFeature={can(user, "post:publish")}
      />
    </div>
  );
}