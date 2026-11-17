import type { MediaSummary } from "@/lib/tmdb/types";
import { MediaCard } from "./MediaCard";

// Horizontally scrolling row on phones, wrapping grid on larger screens.
export function MediaRow({ title, items }: { title: string; items: MediaSummary[] }) {
  return (
    <section aria-labelledby={`${slugId(title)}-heading`} className="flex flex-col gap-4">
      <h2 id={`${slugId(title)}-heading`} className="text-xl font-semibold">
        {title}
      </h2>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
        {items.slice(0, 12).map((item) => (
          <li key={`${item.mediaType}-${item.id}`} className="w-36 shrink-0 snap-start sm:w-auto">
            <MediaCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MediaGrid({ items }: { items: MediaSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {items.map((item) => (
        <li key={`${item.mediaType}-${item.id}`}>
          <MediaCard item={item} />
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
          <div className="aspect-[2/3] animate-pulse rounded-lg bg-zinc-800" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-800" />
        </li>
      ))}
    </ul>
  );
}

function slugId(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}
