"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { changePostStatus } from "@/actions/post-status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StatusAction } from "@/lib/post-workflow";

const labels: Record<StatusAction, string> = {
  submit: "Submit for review",
  publish: "Publish now",
  schedule: "Schedule…",
  draft: "Move to draft",
  archive: "Archive",
};

const primaryActions: StatusAction[] = ["publish", "submit"];

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function PostWorkflowButtons({
  postId,
  actions,
  scheduledAtIso,
}: {
  postId: string;
  actions: StatusAction[];
  scheduledAtIso?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleValue, setScheduleValue] = useState("");
  const [scheduleMin, setScheduleMin] = useState("");
  const [scheduledLabel, setScheduledLabel] = useState("");

  // Shown in the visitor's own timezone, so it's computed in the browser only
  useEffect(() => {
    setScheduledLabel(
      scheduledAtIso ? new Date(scheduledAtIso).toLocaleString() : "",
    );
  }, [scheduledAtIso]);

  function run(action: StatusAction, scheduledAt?: string) {
    startTransition(async () => {
      const result = await changePostStatus({ id: postId, action, scheduledAt });
      if (result.ok) {
        toast.success(result.message);
        setScheduleOpen(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  function openSchedule() {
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

  if (actions.length === 0 && !scheduledLabel) return null;

  return (
    <>
      {scheduledLabel && (
        <span className="text-sm text-muted-foreground">
          Goes live {scheduledLabel}
        </span>
      )}
      {actions.map((action) => (
        <Button
          key={action}
          type="button"
          size="sm"
          variant={primaryActions.includes(action) ? "default" : "outline"}
          disabled={isPending}
          onClick={() => (action === "schedule" ? openSchedule() : run(action))}
        >
          {labels[action]}
        </Button>
      ))}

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
            <Label htmlFor="schedule-at">Publish at</Label>
            <Input
              id="schedule-at"
              type="datetime-local"
              value={scheduleValue}
              min={scheduleMin}
              onChange={(event) => setScheduleValue(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setScheduleOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={isPending} onClick={confirmSchedule}>
              {isPending ? "Scheduling..." : "Schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}