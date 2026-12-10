import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  can,
  type Permission,
  type Resource,
} from "@/lib/auth/permissions";

export class ForbiddenError extends Error {
  constructor(message = "You don't have permission to do that.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Current user from the session, or null. Cached per request. */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  return session?.user ?? null;
});

/** For pages, layouts and actions: redirects to /login if signed out. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For Server Actions and data functions: throws if not allowed. */
export async function requirePermission(
  permission: Permission,
  resource?: Resource,
) {
  const user = await requireUser();
  if (!can(user, permission, resource)) throw new ForbiddenError();
  return user;
}

/** For pages: shows the 404 page if not allowed (hides that the page exists). */
export async function requirePageAccess(permission: Permission) {
  const user = await requireUser();
  if (!can(user, permission)) notFound();
  return user;
}