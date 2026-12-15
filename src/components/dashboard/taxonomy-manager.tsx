"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  updateCategory,
  updateTag,
} from "@/actions/taxonomy";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  taxonomyFormSchema,
  type TaxonomyFormValues,
} from "@/lib/validations/taxonomy";

export type TaxonomyItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
};

type Kind = "category" | "tag";

const config = {
  category: {
    singular: "category",
    plural: "categories",
    basePath: "/category",
    create: createCategory,
    update: updateCategory,
    remove: deleteCategory,
  },
  tag: {
    singular: "tag",
    plural: "tags",
    basePath: "/tag",
    create: createTag,
    update: updateTag,
    remove: deleteTag,
  },
} as const;

function TaxonomyForm({
  kind,
  item,
  onDone,
}: {
  kind: Kind;
  item: TaxonomyItem | null;
  onDone: () => void;
}) {
  const api = config[kind];
  const [isPending, startTransition] = useTransition();
  const form = useForm<TaxonomyFormValues>({
    resolver: zodResolver(taxonomyFormSchema),
    defaultValues: {
      name: item?.name ?? "",
      slug: item?.slug ?? "",
      description: item?.description ?? "",
    },
  });
  const { errors } = form.formState;

  function onSubmit(values: TaxonomyFormValues) {
    startTransition(async () => {
      const result = item
        ? await api.update(item.id, values)
        : await api.create(values);
      if (result.ok) {
        toast.success(result.message);
        onDone();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="taxonomy-name">Name</Label>
        <Input
          id="taxonomy-name"
          disabled={isPending}
          aria-invalid={errors.name ? true : undefined}
          {...form.register("name")}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="taxonomy-slug">URL</Label>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <span>{api.basePath}/</span>
          <Input
            id="taxonomy-slug"
            placeholder={item ? "" : "generated from the name"}
            disabled={isPending}
            {...form.register("slug")}
          />
        </div>
        {errors.slug ? (
          <p className="text-sm text-destructive">{errors.slug.message}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {item
              ? "Changing this changes the public link."
              : "Leave blank to generate it from the name."}
          </p>
        )}
      </div>

      {kind === "category" && (
        <div className="space-y-2">
          <Label htmlFor="taxonomy-description">Description</Label>
          <Textarea
            id="taxonomy-description"
            rows={3}
            disabled={isPending}
            {...form.register("description")}
          />
          {errors.description && (
            <p className="text-sm text-destructive">
              {errors.description.message}
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={onDone}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : item ? "Save changes" : `Add ${api.singular}`}
        </Button>
      </div>
    </form>
  );
}

export function TaxonomyManager({
  kind,
  title,
  description,
  items,
}: {
  kind: Kind;
  title: string;
  description: string;
  items: TaxonomyItem[];
}) {
  const api = config[kind];
  const [isPending, startTransition] = useTransition();
  // "new" = adding, an item = editing, null = dialog closed
  const [editing, setEditing] = useState<TaxonomyItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<TaxonomyItem | null>(null);

  function confirmDelete() {
    if (!deleting) return;
    const target = deleting;
    startTransition(async () => {
      const result = await api.remove(target.id);
      if (result.ok) {
        toast.success(result.message);
        setDeleting(null);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <Plus className="mr-2 size-4" />
          Add {api.singular}
        </Button>
      </div>

      {items.length > 0 ? (
        <div className="rounded-xl border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">URL</TableHead>
                <TableHead className="text-right">Articles</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <p className="font-medium">{item.name}</p>
                    {item.description && (
                      <p className="max-w-md truncate text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Link
                      href={`${api.basePath}/${item.slug}`}
                      target="_blank"
                      className="text-sm text-muted-foreground hover:text-foreground hover:underline"
                    >
                      {api.basePath}/{item.slug}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right">{item.postCount}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${item.name}`}
                        onClick={() => setEditing(item)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${item.name}`}
                        onClick={() => setDeleting(item)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed bg-background px-6 py-16 text-center">
          <p className="font-serif text-xl font-semibold">
            No {api.plural} yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your first {api.singular} to start organizing articles.
          </p>
        </div>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing === "new" ? `Add ${api.singular}` : `Edit ${api.singular}`}
            </DialogTitle>
            <DialogDescription>
              {kind === "category"
                ? "Categories group articles by subject. Each article has one."
                : "Tags are keywords. An article can have several."}
            </DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <TaxonomyForm
              key={editing === "new" ? "new" : editing.id}
              kind={kind}
              item={editing === "new" ? null : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && deleting.postCount > 0
                ? kind === "category"
                  ? `${deleting.postCount} article(s) use this category. They will be kept and become uncategorized.`
                  : `This tag will be removed from ${deleting.postCount} article(s). The articles are kept.`
                : "No articles use it. This can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={confirmDelete}
            >
              {isPending ? "Deleting..." : `Delete ${api.singular}`}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}