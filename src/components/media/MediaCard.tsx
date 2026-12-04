import Image from "next/image";
import { LibraryBadge } from "@/components/library/LibraryBadge";
import { IntentLink } from "./IntentLink";
import type { MediaSummary, MediaType } from "@/lib/tmdb/types";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";

// Image widths: rows use fixed card widths (144/160/176px); grids show two per row on phones.
export const ROW_SIZES = "(min-width: 1024px) 176px, (min-width: 640px) 160px, 144px";
export const GRID_SIZES = "(min-width: 1024px) 180px, (min-width: 640px) 25vw, 45vw";

export function MediaCard({
  item,
  sizes = GRID_SIZES,
  priority = false,
}: {
  item: MediaSummary;
  sizes?: string;
  /** For the first cards on screen: load right away instead of lazily (faster LCP). */
  priority?: boolean;
}) {
  const poster = tmdbImage(item.posterPath, "w342");

  // `group/card` is the hover area; `group` (the link) handles keyboard focus.
  // Adding to the watchlist happens in the hover preview (data-preview) or on
  // the details page; the card itself only shows whether the title is on your list.
  return (
    <div className="group/card relative" data-preview={previewData(item)}>
      <IntentLink
        href={mediaPath(item.mediaType, item.id, item.title)}
        className="group flex flex-col gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        {/* data-tilt: tilts towards the mouse (TiltLayer + globals.css). */}
        <div
          data-tilt
          className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-2 group-hover/card:shadow-xl group-hover/card:shadow-black/40 group-focus-visible:shadow-xl motion-safe:group-hover/card:-translate-y-1.5 motion-safe:group-focus-visible:-translate-y-1.5"
        >
          {poster ? (
            <Image
              src={poster}
              alt={`Poster of ${item.title}`}
              fill
              sizes={sizes}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              className="object-cover transition duration-500 motion-safe:group-hover/card:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-2 text-center text-sm text-muted">No poster</div>
          )}
          {item.voteAverage > 0 && (
            // Sits on the poster image, so it stays dark in both themes.
            <span className="absolute left-2 top-2 rounded bg-zinc-950/80 px-1.5 py-0.5 text-xs font-medium text-amber-400">
              ★ {item.voteAverage.toFixed(1)}
            </span>
          )}
          <LibraryBadge mediaType={item.mediaType} tmdbId={item.id} />
        </div>
        <div>
          {/* Not a heading: a page of 20 cards would flood screen readers' heading list,
            and the cards appear under both h1 and h2 sections. */}
          <p className="line-clamp-2 text-sm font-medium group-hover/card:text-accent-text">{item.title}</p>
          <p className="text-xs text-muted">
            {item.mediaType === "movie" ? "Movie" : "Series"}
            {item.year && ` · ${item.year}`}
          </p>
        </div>
      </IntentLink>
    </div>
  );
}

/**
 * What the hover preview shows (see HoverPreview), stored on the card so the
 * preview needs no extra request. The summary is shortened to keep pages light.
 */
export type PreviewData = {
  id: number;
  mediaType: MediaType;
  title: string;
  meta: string;
  rating: number;
  overview: string;
  backdrop: string | null;
  href: string;
};

function previewData(item: MediaSummary) {
  const overview = item.overview.length > 200 ? `${item.overview.slice(0, 197).trimEnd()}…` : item.overview;
  const data: PreviewData = {
    id: item.id,
    mediaType: item.mediaType,
    title: item.title,
    meta: [item.mediaType === "movie" ? "Movie" : "Series", item.year].filter(Boolean).join(" · "),
    rating: item.voteAverage,
    overview,
    backdrop: tmdbImage(item.backdropPath ?? item.posterPath, item.backdropPath ? "w780" : "w342"),
    href: mediaPath(item.mediaType, item.id, item.title),
  };
  return JSON.stringify(data);
}
