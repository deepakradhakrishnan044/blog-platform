"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { JSONContent } from "@tiptap/core";
import { ExternalLink, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { createPost, updatePost } from "@/actions/posts";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PostStatus } from "@/generated/prisma/enums";
import { postFormSchema, type PostFormValues } from "@/lib/validations/post";
import { cn } from "@/lib/utils";

type Option = { id: string; name: string };

type Props = {
  mode: "create" | "edit";
  postId?: string;
  status?: PostStatus;
  publicSlug?: string;
  defaultValues: PostFormValues;
  categories: Option[];
  tags: Option[];
  canFeature: boolean;
};

function Field({
  label,
  htmlFor,
  error,
  hint,
  counter,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  counter?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={htmlFor}>{label}</Label>
        {counter}
      </div>
      {children}
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span
      className={cn(
        "text-xs text-muted-foreground",
        length > max && "text-destructive",
      )}
    >
      {length}/{max}
    </span>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-xl border bg-background p-5">
      <h2 className="font-serif text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const selectClass =
  "h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function PostForm({
  mode,
  postId,
  status,
  publicSlug,
  defaultValues,
  categories,
  tags,
  canFeature,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues,
  });
  const { errors, isDirty } = form.formState;
    const contentError =
    typeof errors.content?.message === "string"
      ? errors.content.message
      : undefined;

  // Warn before closing the tab with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  function onSubmit(values: PostFormValues) {
    startTransition(async () => {
      // Belt and braces: make sure only plain JSON crosses to the server
      const payload: PostFormValues = {
        ...values,
        content: JSON.parse(JSON.stringify(values.content)) as Record<
          string,
          unknown
        >,
      };

      const result =
        mode === "create" || !postId
          ? await createPost(payload)
          : await updatePost(postId, payload);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      if (mode === "create") {
        toast.success("Draft created.");
        router.replace(`/dashboard/posts/${result.id}/edit`);
      } else {
        toast.success("Changes saved.");
        form.reset({ ...values, slug: result.slug });
        router.refresh();
      }
    });
  }

  const excerptLength = form.watch("excerpt").length;
  const seoTitleLength = form.watch("seoTitle").length;
  const seoDescriptionLength = form.watch("seoDescription").length;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            {mode === "create" ? "New article" : "Edit article"}
          </h1>
          {status && <StatusBadge status={status} />}
        </div>
        <div className="flex items-center gap-2">
          {publicSlug && status === "PUBLISHED" && (
            <Link
              href={`/blog/${publicSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              View on site <ExternalLink className="size-3.5" />
            </Link>
          )}
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Save className="mr-2 size-4" />
            )}
            {isPending
              ? "Saving..."
              : mode === "create"
                ? "Save draft"
                : "Save changes"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Field label="Title" htmlFor="title" error={errors.title?.message}>
            <Input
              id="title"
              placeholder="A clear, specific headline"
              disabled={isPending}
              aria-invalid={errors.title ? true : undefined}
              className="h-12 font-serif text-xl"
              {...form.register("title")}
            />
          </Field>

          <div className="space-y-2">
            <Label>Content</Label>
            <Controller
              control={form.control}
              name="content"
              render={({ field }) => (
                <RichTextEditor
                  value={field.value as JSONContent}
                  onChange={field.onChange}
                  disabled={isPending}
                />
              )}
            />
            {contentError && (
              <p className="text-sm text-destructive">{contentError}</p>
            )}
          </div>

          <Field
            label="Excerpt"
            htmlFor="excerpt"
            error={errors.excerpt?.message}
            hint="A short summary shown on cards and in search results."
            counter={<Counter length={excerptLength} max={300} />}
          >
            <Textarea
              id="excerpt"
              rows={3}
              disabled={isPending}
              {...form.register("excerpt")}
            />
          </Field>
        </div>

        <div className="space-y-6">
          <Panel title="Organization">
            <Field label="Category" htmlFor="categoryId">
              <select
                id="categoryId"
                disabled={isPending}
                className={selectClass}
                {...form.register("categoryId")}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="space-y-2">
              <Label>Tags</Label>
              {tags.length > 0 ? (
                <Controller
                  control={form.control}
                  name="tagIds"
                  render={({ field }) => (
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => {
                        const selected = field.value.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            aria-pressed={selected}
                            disabled={isPending}
                            onClick={() =>
                              field.onChange(
                                selected
                                  ? field.value.filter((id) => id !== tag.id)
                                  : [...field.value, tag.id],
                              )
                            }
                            className={cn(
                              "rounded-full border px-3 py-1 text-sm transition-colors",
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "text-muted-foreground hover:bg-muted",
                            )}
                          >
                            {tag.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  No tags exist yet.
                </p>
              )}
              {errors.tagIds?.message && (
                <p className="text-sm text-destructive">
                  {errors.tagIds.message}
                </p>
              )}
            </div>

            {canFeature && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 rounded border"
                  disabled={isPending}
                  {...form.register("featured")}
                />
                Feature on the homepage
              </label>
            )}
          </Panel>

          <Panel title="URL">
            <Field
              label="Slug"
              htmlFor="slug"
              error={errors.slug?.message}
              hint={
                mode === "create"
                  ? "Leave blank to generate it from the title."
                  : "Changing this changes the article's public link."
              }
            >
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <span>/blog/</span>
                <Input
                  id="slug"
                  placeholder="my-article"
                  disabled={isPending}
                  {...form.register("slug")}
                />
              </div>
            </Field>
          </Panel>

          <Panel title="Search engines">
            <Field
              label="SEO title"
              htmlFor="seoTitle"
              error={errors.seoTitle?.message}
              hint="Defaults to the article title."
              counter={<Counter length={seoTitleLength} max={70} />}
            >
              <Input
                id="seoTitle"
                disabled={isPending}
                {...form.register("seoTitle")}
              />
            </Field>
            <Field
              label="SEO description"
              htmlFor="seoDescription"
              error={errors.seoDescription?.message}
              hint="Defaults to the excerpt."
              counter={<Counter length={seoDescriptionLength} max={160} />}
            >
              <Textarea
                id="seoDescription"
                rows={3}
                disabled={isPending}
                {...form.register("seoDescription")}
              />
            </Field>
          </Panel>
        </div>
      </div>
    </form>
  );
}