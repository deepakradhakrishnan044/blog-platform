import type { Metadata } from "next";
import { TaxonomyManager } from "@/components/dashboard/taxonomy-manager";
import { getCategoriesForAdmin } from "@/data/taxonomy";
import { requirePageAccess } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requirePageAccess("taxonomy:manage");
  const categories = await getCategoriesForAdmin();

  return (
    <TaxonomyManager
      kind="category"
      title="Categories"
      description="Broad subjects that group your articles."
      items={categories}
    />
  );
}