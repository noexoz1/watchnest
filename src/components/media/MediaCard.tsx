import Image from "next/image";
import { ViewTransition } from "react";
import { QuickAddButton } from "@/components/library/QuickAddButton";
import { IntentLink } from "./IntentLink";
import type { MediaSummary, MediaType } from "@/lib/tmdb/types";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";

// Image widths: rows use fixed card widths (144/160/176px); grids show two per row on phones.
export const ROW_SIZES = "(min-width: 1024px) 176px, (min-width: 640px) 160px, 144px";
export const GRID_SIZES = "(min-width: 1024px) 180px, (min-width: 640px) 25vw, 45vw";

/** Shared by a card's poster and the details page poster, so one morphs into the other. */
export function posterTransitionName(mediaType: MediaType, id: number) {
  return `poster-${mediaType}-${id}`;
}

export function MediaCard({
  item,
  sizes = GRID_SIZES,
  priority = false,
  morph = true,
}: {
  item: MediaSummary;
  sizes?: string;
  /** For the first cards on screen: load right away instead of lazily (faster LCP). */
  priority?: boolean;
  /** Poster grows into the details page on click. Transition names must be unique
      on a page, so pass false for a title that already has a card higher up. */
  morph?: boolean;
}) {
  const poster = tmdbImage(item.posterPath, "w342");

  // The quick-add button sits next to the link, not inside it: a button inside
  // a link is invalid HTML and confuses keyboard and screen-reader users.
  // `group/card` is the hover area for both; `group` (the link) handles focus.
  return (
    <div className="group/card relative" data-preview={previewData(item)}>
      <IntentLink
        href={mediaPath(item.mediaType, item.id, item.title)}
        className="group flex flex-col gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <PosterTransition name={morph ? posterTransitionName(item.mediaType, item.id) : null}>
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
              <div className="flex h-full items-center justify-center p-2 text-center text-sm text-muted">
                No poster
              </div>
            )}
            {item.voteAverage > 0 && (
              // Sits on the poster image, so it stays dark in both themes.
              <span className="absolute left-2 top-2 rounded bg-zinc-950/80 px-1.5 py-0.5 text-xs font-medium text-amber-400">
                ★ {item.voteAverage.toFixed(1)}
              </span>
            )}
          </div>
        </PosterTransition>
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
      <QuickAddButton mediaType={item.mediaType} tmdbId={item.id} title={item.title} />
    </div>
  );
}

function PosterTransition({ name, children }: { name: string | null; children: React.ReactNode }) {
  if (!name) return children;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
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
