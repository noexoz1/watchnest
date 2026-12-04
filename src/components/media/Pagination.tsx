import Link from "next/link";

// Previous / next links for paged lists (search results, genre pages). Plain
// links, so every page has its own URL that can be shared or bookmarked.
export function Pagination({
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
  const link = "rounded-md border border-line-strong px-4 py-2 hover:bg-surface-2";

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-4 text-sm">
      {page > 1 && (
        <Link href={{ pathname, query: { ...query, page: page - 1 } }} className={link}>
          ← Previous
        </Link>
      )}
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      {page < totalPages && (
        <Link href={{ pathname, query: { ...query, page: page + 1 } }} className={link}>
          Next →
        </Link>
      )}
    </nav>
  );
}
