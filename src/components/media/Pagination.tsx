import Link from "@/components/i18n/Link";
import { getText } from "@/lib/i18n/server";

// Previous / next links for paged lists (search results, genre pages). Plain
// links, so every page has its own URL that can be shared or bookmarked.
export async function Pagination({
  pathname,
  query = {},
  page,
  totalPages,
}: {
  pathname: string;
  /** Other query parameters to keep, e.g. the search text or sort order. */
  query?: Record<string, string>;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const { pagination } = await getText();
  const link = "rounded-md border border-line-strong px-4 py-2 hover:bg-surface-2";

  return (
    <nav aria-label={pagination.label} className="mt-10 flex items-center justify-center gap-4 text-sm">
      {page > 1 && (
        <Link href={{ pathname, query: { ...query, page: page - 1 } }} className={link}>
          {pagination.previous}
        </Link>
      )}
      <span className="text-muted">
        {pagination.page(page, totalPages)}
      </span>
      {page < totalPages && (
        <Link href={{ pathname, query: { ...query, page: page + 1 } }} className={link}>
          {pagination.next}
        </Link>
      )}
    </nav>
  );
}
