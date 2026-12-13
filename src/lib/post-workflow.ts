import type { PostStatus } from "@/generated/prisma/enums";
import { can, type Actor } from "@/lib/auth/permissions";

export type StatusAction = "submit" | "publish" | "schedule" | "draft" | "archive";

/** Statuses an action may be run from. */
export const allowedFrom: Record<StatusAction, PostStatus[]> = {
  submit: ["DRAFT"],
  publish: ["DRAFT", "IN_REVIEW", "SCHEDULED", "ARCHIVED"],
  schedule: ["DRAFT", "IN_REVIEW", "SCHEDULED", "ARCHIVED"],
  draft: ["IN_REVIEW", "SCHEDULED", "PUBLISHED", "ARCHIVED"],
  archive: ["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED"],
};

type PostRef = { authorId: string; status: PostStatus };

export function canRunAction(
  actor: Actor,
  action: StatusAction,
  post: PostRef,
): boolean {
  if (!allowedFrom[action].includes(post.status)) return false;
  const resource = { ownerId: post.authorId, status: post.status };
  // Submitting is an edit; everything else is a publishing decision
  return action === "submit"
    ? can(actor, "post:update", resource)
    : can(actor, "post:publish", resource);
}

/** What the current user may do with one article (drives the row menu). */
export function getRowPermissions(actor: Actor, post: PostRef) {
  const resource = { ownerId: post.authorId, status: post.status };
  const canPublish = can(actor, "post:publish", resource);

  const actions = (Object.keys(allowedFrom) as StatusAction[]).filter(
    (action) =>
      canRunAction(actor, action, post) &&
      // Editors and admins publish directly, so "submit" would only be noise
      !(action === "submit" && canPublish),
  );

  return {
    actions,
    canEdit: can(actor, "post:update", resource),
    canDelete: can(actor, "post:delete", resource),
    canFeature: canPublish,
  };
}