import {
  DashboardShell,
  type NavItem,
} from "@/components/dashboard/dashboard-shell";
import { can, type Permission } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";

const NAV: (NavItem & { permission: Permission })[] = [
  { href: "/dashboard", label: "Overview", icon: "overview", permission: "dashboard:access" },
  { href: "/dashboard/posts", label: "Articles", icon: "posts", permission: "dashboard:access" },
  { href: "/dashboard/categories", label: "Categories", icon: "categories", permission: "taxonomy:manage" },
  { href: "/dashboard/tags", label: "Tags", icon: "tags", permission: "taxonomy:manage" },
  { href: "/dashboard/media", label: "Media", icon: "media", permission: "media:upload" },
  { href: "/dashboard/users", label: "Users", icon: "users", permission: "user:manage" },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Validates the session against the database (the proxy only checks the cookie)
  const user = await requireUser();

  // Only show the links this role is allowed to use
  const items: NavItem[] = NAV.filter((item) => can(user, item.permission)).map(
    ({ href, label, icon }) => ({ href, label, icon }),
  );

  return (
    <DashboardShell
      items={items}
      user={{ name: user.name ?? null, email: user.email ?? null, role: user.role }}
    >
      {children}
    </DashboardShell>
  );
}