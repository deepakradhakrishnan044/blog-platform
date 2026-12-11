import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function buildHref(basePath: string, page: number, q?: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

/** Page numbers to show: first, last, and the current page with its neighbours. */
function getPages(current: number, total: number): (number | "gap")[] {
  const pages = [
    ...new Set(
      [1, total, current - 1, current, current + 1].filter(
        (p) => p >= 1 && p <= total,
      ),
    ),
  ].sort((a, b) => a - b);

  const result: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    const previous = pages[i - 1];
    if (previous !== undefined && p - previous > 1) result.push("gap");
    result.push(p);
  });
  return result;
}

const itemClass =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-3 text-sm transition-colors";

export function PaginationNav({
  basePath,
  page,
  totalPages,
  q,
}: {
  basePath: string;
  page: number;
  totalPages: number;
  q?: string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={buildHref(basePath, page - 1, q)}
          className={cn(itemClass, "hover:bg-muted")}
          aria-label="Previous page"
        >
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span
          className={cn(itemClass, "opacity-40")}
          aria-disabled="true"
        >
          <ChevronLeft className="size-4" />
        </span>
      )}

      {getPages(page, totalPages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(basePath, item, q)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              itemClass,
              item === page
                ? "border-primary bg-primary text-primary-foreground"
                : "hover:bg-muted",
            )}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={buildHref(basePath, page + 1, q)}
          className={cn(itemClass, "hover:bg-muted")}
          aria-label="Next page"
        >
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span
          className={cn(itemClass, "opacity-40")}
          aria-disabled="true"
        >
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}