import type { Metadata } from "next";
import { PostForm } from "@/components/dashboard/post-form";
import { getEditorOptions } from "@/data/post-editor";
import { can } from "@/lib/auth/permissions";
import { requirePageAccess } from "@/lib/auth/session";
import type { PostFormValues } from "@/lib/validations/post";

export const metadata: Metadata = { title: "New article" };

const emptyValues: PostFormValues = {
  title: "",
  slug: "",
  excerpt: "",
  content: { type: "doc", content: [{ type: "paragraph" }] },
  categoryId: "",
  tagIds: [],
  featured: false,
  seoTitle: "",
  seoDescription: "",
};

export default async function NewPostPage() {
  const user = await requirePageAccess("post:create");
  const { categories, tags } = await getEditorOptions();

  return (
    <PostForm
      mode="create"
      defaultValues={emptyValues}
      categories={categories}
      tags={tags}
      canFeature={can(user, "post:publish")}
    />
  );
}