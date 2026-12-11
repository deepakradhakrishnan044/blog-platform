import Link from "next/link";
import { siteConfig } from "@/lib/site";

type NavCategory = { name: string; slug: string };

export function SiteFooter({ categories }: { categories: NavCategory[] }) {
  return (
    <footer className="mt-24 border-t bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-3">
        <div className="space-y-3">
          <p className="font-serif text-xl font-semibold">{siteConfig.name}</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            {siteConfig.description}
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Explore
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/blog" className="hover:underline">
                All articles
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Team
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/dashboard" className="hover:underline">
                Staff sign in
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
      </div>
    </footer>
  );
}