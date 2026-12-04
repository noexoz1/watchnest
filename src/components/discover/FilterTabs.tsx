import Link from "next/link";
import type { LinkProps } from "next/link";
import type { DiscoverSort } from "@/lib/tmdb/types";

export const SORT_LABELS: Record<DiscoverSort, string> = {
  popular: "Popular",
  new: "Newest",
  top: "Top rated",
};

/** Reads ?sort= from the URL; anything unknown falls back to "popular". */
export function parseSort(value: string | string[] | undefined): DiscoverSort {
  return value === "top" || value === "new" ? value : "popular";
}

/** Reads ?page= from the URL, kept within TMDB's 1–500 range. */
export function parsePage(value: string | string[] | undefined) {
  return Math.min(500, Math.max(1, Number(value) || 1));
}

// A row of segmented options (e.g. Popular / Newest / Top rated). They are
// links, not buttons: each option is its own URL, so it can be shared, the
// back button works and it needs no JavaScript. aria-current marks the
// selected one for screen readers.
export function FilterTabs({
  label,
  options,
}: {
  label: string;
  options: { key: string; label: string; href: LinkProps["href"]; current: boolean }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex gap-1 rounded-lg border border-line p-1 text-sm">
        {options.map((option) => (
          <li key={option.key}>
            <Link
              href={option.href}
              aria-current={option.current ? "page" : undefined}
              className={`block rounded-md px-3 py-1.5 ${
                option.current ? "bg-surface-2 font-medium text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
