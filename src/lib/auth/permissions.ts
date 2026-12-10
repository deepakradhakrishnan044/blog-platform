import type { PostStatus, Role } from "@/generated/prisma/enums";

export type Permission =
  | "dashboard:access"
  | "user:manage"
  | "taxonomy:manage" // categories and tags
  | "post:create"
  | "post:update"
  | "post:delete"
  | "post:publish" // publish, schedule, unpublish, archive
  | "media:upload"
  | "media:delete";

export type Actor = { id: string; role: Role };

/** The thing being acted on, for ownership checks (a post or a media asset). */
export type Resource = { ownerId: string; status?: PostStatus };

export function can(
  actor: Actor,
  permission: Permission,
  resource?: Resource,
): boolean {
  switch (actor.role) {
    case "ADMIN":
      return true;

    case "EDITOR":
      return permission !== "user:manage";

    case "AUTHOR": {
      const isOwner = resource?.ownerId === actor.id;
      switch (permission) {
        case "dashboard:access":
        case "post:create":
        case "media:upload":
          return true;
        case "post:update":
          // Own posts, and only before publication
          return (
            isOwner &&
            (resource?.status === "DRAFT" || resource?.status === "IN_REVIEW")
          );
        case "post:delete":
          return isOwner && resource?.status === "DRAFT";
        case "media:delete":
          return isOwner;
        default:
          return false; // user:manage, taxonomy:manage, post:publish
      }
    }

    default:
      return false;
  }
}