import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { getCategoriesWithCounts } from "@/data/posts";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const categories = (await getCategoriesWithCounts())
    .filter((c) => c.postCount > 0)
    .slice(0, 6)
    .map(({ name, slug }) => ({ name, slug }));

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader categories={categories} />
      <div className="flex-1">{children}</div>
      <SiteFooter categories={categories} />
    </div>
  );
}