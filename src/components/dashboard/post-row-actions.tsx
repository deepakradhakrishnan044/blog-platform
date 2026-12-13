"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import {
  changePostStatus,
  deletePost,
  setPostFeatured,
} from "@/actions/post-status";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StatusAction } from "@/lib/post-workflow";
import { cn } from "@/lib/utils";

const actionLabels: Record<StatusAction, string> = {
  submit: "Submit for review",
  publish: "Publish now",
  schedule: "Schedule…",
  draft: "Move to draft",
  archive: "Archive",
};

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type Props = {
  post: { id: string; title: string; featured: boolean };
  actions: StatusAction[];
  canEdit: boolean;
  canDelete: boolean;
  canFeature: boolean;
};

export function PostRowActions({
  post,
  actions,
  canEdit,
  canDelete,
  canFeature,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleValue, setScheduleValue] = useState("");
  const [scheduleMin, setScheduleMin] = useState("");

  if (!canEdit && !canDelete && !canFeature && actions.length === 0) {
    return null;
  }

  function run(action: StatusAction, scheduledAt?: string) {
    startTransition(async () => {
      const result = await changePostStatus({
        id: post.id,
        action,
        scheduledAt,
      });
      if (result.ok) {
        toast.success(result.message);
        setScheduleOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  function openSchedule() {
    // Computed on click (browser only) so server and client HTML never differ
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    setScheduleValue(toLocalInput(tomorrow));
    setScheduleMin(toLocalInput(new Date()));
    setScheduleOpen(true);
  }

  function confirmSchedule() {
    const when = new Date(scheduleValue);
    if (!scheduleValue || Number.isNaN(when.getTime())) {
      toast.error("Pick a date and time.");
      return;
    }
    run("schedule", when.toISOString());
  }

  function toggleFeatured() {
    startTransition(async () => {
      const result = await setPostFeatured(post.id, !post.featured);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });
  }

  function confirmDelete() {
    startTransition(async () => {
      const result = await deletePost(post.id);
      if (result.ok) {
        toast.success(result.message);
        setDeleteOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={`Actions for ${post.title}`}
          disabled={isPending}
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {canEdit && (
            <DropdownMenuItem
              onClick={() => router.push(`/dashboard/posts/${post.id}/edit`)}
            >
              Edit
            </DropdownMenuItem>
          )}
          {actions.map((action) => (
            <DropdownMenuItem
              key={action}
              onClick={() =>
                action === "schedule" ? openSchedule() : run(action)
              }
            >
              {actionLabels[action]}
            </DropdownMenuItem>
          ))}
          {canFeature && (
            <DropdownMenuItem onClick={toggleFeatured}>
              {post.featured ? "Remove from featured" : "Mark as featured"}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this article?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{post.title}&rdquo; will be permanently removed. This
              can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={confirmDelete}
            >
              {isPending ? "Deleting..." : "Delete article"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule publication</DialogTitle>
            <DialogDescription>
              The article goes live automatically at this time. Times use your
              browser&apos;s timezone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`schedule-${post.id}`}>Publish at</Label>
            <Input
              id={`schedule-${post.id}`}
              type="datetime-local"
              value={scheduleValue}
              min={scheduleMin}
              onChange={(event) => setScheduleValue(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => setScheduleOpen(false)}
            >
              Cancel
            </Button>
            <Button disabled={isPending} onClick={confirmSchedule}>
              {isPending ? "Scheduling..." : "Schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}