"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Trash2, UserCheck, UserPlus, UserX } from "lucide-react";
import { toast } from "sonner";
import {
  deleteUser,
  inviteUser,
  setUserActive,
  updateUser,
} from "@/actions/users";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
import {
  inviteUserSchema,
  type UserFormValues,
  type UserRoleValue,
} from "@/lib/validations/user";
import { cn } from "@/lib/utils";

export type UserRow = {
  id: string;
  name: string | null;
  email: string;
  role: UserRoleValue;
  isActive: boolean;
  invited: boolean;
  postCount: number;
  mediaCount: number;
  joined: string;
};

const roleHelp: Record<UserRoleValue, string> = {
  ADMIN: "Full access, including users.",
  EDITOR: "Manages and publishes all articles, categories and tags.",
  AUTHOR: "Writes their own articles and submits them for review.",
};

function StatusPill({ user }: { user: UserRow }) {
  const base = "border-transparent font-medium";
  if (!user.isActive) {
    return (
      <Badge variant="outline" className={cn(base, "bg-muted text-muted-foreground")}>
        Inactive
      </Badge>
    );
  }
  if (user.invited) {
    return (
      <Badge
        variant="outline"
        className={cn(base, "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300")}
      >
        Invited
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={cn(base, "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300")}
    >
      Active
    </Badge>
  );
}

function UserForm({
  user,
  isSelf,
  onDone,
}: {
  user: UserRow | null;
  isSelf: boolean;
  onDone: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<UserFormValues>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      email: user?.email ?? "",
      name: user?.name ?? "",
      role: user?.role ?? "AUTHOR",
    },
  });
  const { errors } = form.formState;
  const role = form.watch("role");

  function onSubmit(values: UserFormValues) {
    startTransition(async () => {
      const result = user
        ? await updateUser(user.id, values)
        : await inviteUser(values);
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
        <Label htmlFor="user-email">Email</Label>
        <Input
          id="user-email"
          type="email"
          // readOnly (not disabled) so the value is still submitted
          readOnly={user !== null}
          className={user ? "bg-muted" : undefined}
          disabled={isPending}
          aria-invalid={errors.email ? true : undefined}
          {...form.register("email")}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="user-name">Name</Label>
        <Input id="user-name" disabled={isPending} {...form.register("name")} />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="user-role">Role</Label>
        <select
          id="user-role"
          disabled={isPending}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          {...form.register("role")}
        >
          <option value="AUTHOR">Author</option>
          <option value="EDITOR">Editor</option>
          <option value="ADMIN">Admin</option>
        </select>
        <p className="text-xs text-muted-foreground">
          {roleHelp[role]}
          {isSelf && " You can't change your own role."}
        </p>
      </div>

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
          {isPending ? "Saving..." : user ? "Save changes" : "Add user"}
        </Button>
      </div>
    </form>
  );
}

export function UsersManager({
  users,
  currentUserId,
}: {
  users: UserRow[];
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();
  // "new" = adding, a user = editing, null = dialog closed
  const [editing, setEditing] = useState<UserRow | "new" | null>(null);
  const [deactivating, setDeactivating] = useState<UserRow | null>(null);
  const [deleting, setDeleting] = useState<UserRow | null>(null);

  function reactivate(user: UserRow) {
    startTransition(async () => {
      const result = await setUserActive(user.id, true);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });
  }

  function confirmDeactivate() {
    if (!deactivating) return;
    const target = deactivating;
    startTransition(async () => {
      const result = await setUserActive(target.id, false);
      if (result.ok) {
        toast.success(result.message);
        setDeactivating(null);
      } else {
        toast.error(result.error);
      }
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const target = deleting;
    startTransition(async () => {
      const result = await deleteUser(target.id);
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
            Users
          </h1>
          <p className="text-muted-foreground">
            Access is by invitation only. Add someone, then they sign in with a
            link sent to their email.
          </p>
        </div>
        <Button onClick={() => setEditing("new")}>
          <UserPlus className="mr-2 size-4" />
          Add user
        </Button>
      </div>

      <div className="rounded-xl border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden text-right md:table-cell">
                Articles
              </TableHead>
              <TableHead className="hidden lg:table-cell">Added</TableHead>
              <TableHead className="w-32">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <p className="font-medium">
                      {user.name ?? user.email}
                      {isSelf && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (you)
                        </span>
                      )}
                    </p>
                    {user.name && (
                      <p className="text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{user.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <StatusPill user={user} />
                  </TableCell>
                  <TableCell className="hidden text-right md:table-cell">
                    {user.postCount}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {user.joined}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${user.email}`}
                        disabled={isPending}
                        onClick={() => setEditing(user)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      {!isSelf &&
                        (user.isActive ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Deactivate ${user.email}`}
                            disabled={isPending}
                            onClick={() => setDeactivating(user)}
                          >
                            <UserX className="size-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Reactivate ${user.email}`}
                            disabled={isPending}
                            onClick={() => reactivate(user)}
                          >
                            <UserCheck className="size-4" />
                          </Button>
                        ))}
                      {!isSelf && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${user.email}`}
                          disabled={isPending}
                          onClick={() => setDeleting(user)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add user" : "Edit user"}</DialogTitle>
            <DialogDescription>
              {editing === "new"
                ? "They can sign in right away using this email."
                : "Update their name or role. Role changes apply immediately."}
            </DialogDescription>
          </DialogHeader>
          {editing !== null && (
            <UserForm
              key={editing === "new" ? "new" : editing.id}
              user={editing === "new" ? null : editing}
              isSelf={editing !== "new" && editing.id === currentUserId}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deactivating !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivating(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Deactivate {deactivating?.name ?? deactivating?.email}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              They will be signed out immediately and can&apos;t sign in until
              you reactivate them. Their articles are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={confirmDeactivate}
            >
              {isPending ? "Deactivating..." : "Deactivate"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.name ?? deleting?.email}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && (deleting.postCount > 0 || deleting.mediaCount > 0)
                ? "This user has articles or uploads, so they can't be deleted. Deactivate them instead."
                : "This permanently removes the user. This can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={
                isPending ||
                (deleting !== null &&
                  (deleting.postCount > 0 || deleting.mediaCount > 0))
              }
              onClick={confirmDelete}
            >
              {isPending ? "Deleting..." : "Delete user"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}