"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { statusLabels } from "@/components/dashboard/status-badge";
import type { PostStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

type Filters = { q: string; status: string; category: string };

const selectClass =
  "h-9 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function PostFilters({
  initial,
  categories,
}: {
  initial: Filters;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(initial.q);

  function apply(next: Partial<Filters>) {
    const merged = { ...initial, ...next };
    const params = new URLSearchParams();
    if (merged.q) params.set("q", merged.q);
    if (merged.status) params.set("status", merged.status);
    if (merged.category) params.set("category", merged.category);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
  }

  const hasFilters = Boolean(initial.q || initial.status || initial.category);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          apply({ q: query.trim() });
        }}
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles"
            aria-label="Search titles"
            className="w-56 pl-9"
          />
        </div>
        <Button type="submit" variant="secondary" disabled={isPending}>
          Search
        </Button>
      </form>

      <select
        aria-label="Filter by status"
        value={initial.status}
        onChange={(event) => apply({ status: event.target.value })}
        disabled={isPending}
        className={selectClass}
      >
        <option value="">All statuses</option>
        {(Object.keys(statusLabels) as PostStatus[]).map((status) => (
          <option key={status} value={status}>
            {statusLabels[status]}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by category"
        value={initial.category}
        onChange={(event) => apply({ category: event.target.value })}
        disabled={isPending}
        className={cn(selectClass, "max-w-48")}
      >
        <option value="">All categories</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={() => {
            setQuery("");
            apply({ q: "", status: "", category: "" });
          }}
        >
          <X className="mr-1 size-4" />
          Clear
        </Button>
      )}
    </div>
  );
}