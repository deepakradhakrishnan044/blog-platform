import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostForm } from "@/components/dashboard/post-form";
import { getEditorOptions, getPostForEdit } from "@/data/post-editor";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import type { PostFormValues } from "@/lib/validations/post";

export const metadata: Metadata = { title: "Edit article" };

type Props = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: Props) {
  const { id } = await params;
  const user = await requireUser();

  const post = await getPostForEdit(id);
  if (!post) notFound();
  // Hide articles the user may not edit, instead of revealing they exist
  if (
    !can(user, "post:update", { ownerId: post.authorId, status: post.status })
  ) {
    notFound();
  }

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
    <PostForm
      mode="edit"
      postId={post.id}
      status={post.status}
      publicSlug={post.slug}
      defaultValues={defaultValues}
      categories={categories}
      tags={tags}
      canFeature={can(user, "post:publish")}
    />
  );
}