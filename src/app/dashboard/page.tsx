import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <div className="space-y-2">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        Welcome, {user.name ?? user.email}
      </h1>
      <p className="text-muted-foreground">
        You&apos;re signed in as {user.role}. The full dashboard arrives in
        Phase 6.
      </p>
    </div>
  );
}