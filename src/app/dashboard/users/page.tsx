import type { Metadata } from "next";
import { format } from "date-fns";
import { UsersManager } from "@/components/dashboard/users-manager";
import { getUsersForAdmin } from "@/data/users";
import { requirePageAccess } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const admin = await requirePageAccess("user:manage");
  const users = await getUsersForAdmin();

  return (
    <UsersManager
      currentUserId={admin.id}
      users={users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        invited: user.invited,
        postCount: user.postCount,
        mediaCount: user.mediaCount,
        // Formatted on the server so every browser shows the same text
        joined: format(user.createdAt, "MMM d, yyyy"),
      }))}
    />
  );
}