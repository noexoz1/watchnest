import type { MediaSummary } from "@/lib/tmdb/types";
import { GRID_SIZES, MediaCard, ROW_SIZES } from "./MediaCard";
import { RowScroller } from "./RowScroller";

// Sideways-scrolling row of cards on every screen size, with arrow buttons on
// larger screens. `priority`: the first posters load eagerly (use only for a row
// at the very top of a page).
export function MediaRow({
  title,
  items,
  priority = false,
  noMorph,
}: {
  title: string;
  items: MediaSummary[];
  priority?: boolean;
  /** Keys ("movie-27205") of titles already shown higher on the page: their
      cards skip the poster morph, since transition names must be unique. */
  noMorph?: Set<string>;
}) {
  return (
    <section data-reveal aria-labelledby={`${slugId(title)}-heading`} className="flex flex-col gap-1">
      <h2 id={`${slugId(title)}-heading`} className="font-display text-3xl tracking-wide sm:text-4xl">
        {title}
      </h2>
      <RowScroller label={title}>
        {items.slice(0, 18).map((item, i) => {
          const key = mediaKey(item);
          return (
            <li key={key} className="w-36 shrink-0 snap-start sm:w-40 lg:w-44">
              <MediaCard item={item} sizes={ROW_SIZES} priority={priority && i < 3} morph={!noMorph?.has(key)} />
            </li>
          );
        })}
      </RowScroller>
    </section>
  );
}

export function MediaGrid({ items, priority = false }: { items: MediaSummary[]; priority?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {items.map((item, i) => (
        <li key={`${item.mediaType}-${item.id}`} data-reveal>
          <MediaCard item={item} sizes={GRID_SIZES} priority={priority && i < 4} />
        </li>
      ))}
    </ul>
  );
}

export function MediaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul aria-hidden className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex flex-col gap-2">
          <div className="aspect-[2/3] animate-pulse rounded-lg bg-surface-2" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
        </li>
      ))}
    </ul>
  );
}

export function mediaKey(item: Pick<MediaSummary, "mediaType" | "id">) {
  return `${item.mediaType}-${item.id}`;
}

function slugId(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
