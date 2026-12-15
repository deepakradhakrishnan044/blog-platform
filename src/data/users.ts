import { db } from "@/lib/db";

export async function getUsersForAdmin() {
  const users = await db.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      _count: { select: { posts: true, media: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return users.map(({ _count, emailVerified, ...user }) => ({
    ...user,
    // Never signed in yet
    invited: emailVerified === null,
    postCount: _count.posts,
    mediaCount: _count.media,
  }));
}