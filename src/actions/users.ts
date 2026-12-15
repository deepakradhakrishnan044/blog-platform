"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { inviteUserSchema, updateUserSchema } from "@/lib/validations/user";

export type UserActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const FORBIDDEN: UserActionResult = {
  ok: false,
  error: "You don't have permission to do that.",
};
const GENERIC_ERROR: UserActionResult = {
  ok: false,
  error: "Something went wrong. Please try again.",
};

/** The signed-in admin, or null for everyone else. */
async function getAdmin() {
  const user = await requireUser();
  return can(user, "user:manage") ? user : null;
}

async function hasOtherActiveAdmin(excludeId: string) {
  const count = await db.user.count({
    where: { role: "ADMIN", isActive: true, id: { not: excludeId } },
  });
  return count > 0;
}

function refresh() {
  revalidatePath("/dashboard/users");
}

export async function inviteUser(input: unknown): Promise<UserActionResult> {
  if (!(await getAdmin())) return FORBIDDEN;

  const parsed = inviteUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { email, name, role } = parsed.data;

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "A user with this email already exists." };
  }

  try {
    await db.user.create({
      data: { email, name: name || null, role },
    });
  } catch (error) {
    console.error("Adding user failed:", error);
    return GENERIC_ERROR;
  }
  refresh();
  return {
    ok: true,
    message: "User added. They can now sign in with this email.",
  };
}

export async function updateUser(
  id: string,
  input: unknown,
): Promise<UserActionResult> {
  const admin = await getAdmin();
  if (!admin) return FORBIDDEN;

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { name, role } = parsed.data;

  const target = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });
  if (!target) return { ok: false, error: "User not found." };

  if (target.id === admin.id && role !== target.role) {
    return { ok: false, error: "You can't change your own role." };
  }
  if (
    target.role === "ADMIN" &&
    role !== "ADMIN" &&
    !(await hasOtherActiveAdmin(id))
  ) {
    return { ok: false, error: "There must be at least one active admin." };
  }

  try {
    await db.user.update({ where: { id }, data: { name: name || null, role } });
  } catch (error) {
    console.error("Updating user failed:", error);
    return GENERIC_ERROR;
  }
  refresh();
  return { ok: true, message: "User updated." };
}

export async function setUserActive(
  id: string,
  active: boolean,
): Promise<UserActionResult> {
  const admin = await getAdmin();
  if (!admin) return FORBIDDEN;

  const target = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });
  if (!target) return { ok: false, error: "User not found." };

  if (!active) {
    if (target.id === admin.id) {
      return { ok: false, error: "You can't deactivate your own account." };
    }
    if (target.role === "ADMIN" && !(await hasOtherActiveAdmin(id))) {
      return { ok: false, error: "There must be at least one active admin." };
    }
  }

  try {
    await db.user.update({ where: { id }, data: { isActive: active } });
    // Deactivated users are signed out everywhere immediately
    if (!active) await db.session.deleteMany({ where: { userId: id } });
  } catch (error) {
    console.error("Changing user status failed:", error);
    return GENERIC_ERROR;
  }
  refresh();
  return {
    ok: true,
    message: active ? "User reactivated." : "User deactivated and signed out.",
  };
}

export async function deleteUser(id: string): Promise<UserActionResult> {
  const admin = await getAdmin();
  if (!admin) return FORBIDDEN;

  if (id === admin.id) {
    return { ok: false, error: "You can't delete your own account." };
  }

  const target = await db.user.findUnique({
    where: { id },
    select: {
      role: true,
      _count: { select: { posts: true, media: true } },
    },
  });
  if (!target) return { ok: false, error: "User not found." };

  if (target._count.posts > 0 || target._count.media > 0) {
    return {
      ok: false,
      error: "This user has articles or uploads. Deactivate them instead.",
    };
  }
  if (target.role === "ADMIN" && !(await hasOtherActiveAdmin(id))) {
    return { ok: false, error: "There must be at least one active admin." };
  }

  try {
    await db.user.delete({ where: { id } });
  } catch (error) {
    console.error("Deleting user failed:", error);
    return GENERIC_ERROR;
  }
  refresh();
  return { ok: true, message: "User deleted." };
}
