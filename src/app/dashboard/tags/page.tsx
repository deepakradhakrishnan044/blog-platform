import type { Metadata } from "next";
import { TaxonomyManager } from "@/components/dashboard/taxonomy-manager";
import { getTagsForAdmin } from "@/data/taxonomy";
import { requirePageAccess } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Tags" };

export default async function TagsPage() {
  await requirePageAccess("taxonomy:manage");
  const tags = await getTagsForAdmin();

  return (
    <TaxonomyManager
      kind="tag"
      title="Tags"
      description="Keywords that connect related articles."
      items={tags}
    />
  );
}