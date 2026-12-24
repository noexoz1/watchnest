"use client";

import type { MediaType } from "@/lib/tmdb/types";
import { useLocale, useText } from "@/components/i18n/LocaleProvider";
import { formatScore } from "@/lib/i18n/config";
import { HeartIcon } from "./HeartIcon";
import { CheckIcon, EyeIcon } from "./icons";
import { useLibrary } from "./library-store";

// What the user already did with a title, small in the corner of its poster: a
// check for "Want to watch", or a dark strip with an eye (watched), a heart
// (liked) and their own rating. Not buttons: that is all done in the hover
// preview or on the details page, so nothing on the card looks clickable apart
// from the card itself.
//
// It sits inside the card's link, so its hidden text becomes part of the
// link's name for screen readers ("... Watched, Your rating: 8.5").
export function LibraryBadge({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const t = useText();
  const locale = useLocale();
  const { ready, items, marks } = useLibrary();
  if (!ready) return null;

  const key = `${mediaType}-${tmdbId}`;
  const status = items[key];
  const { rating, liked } = marks[key] ?? {};
  const watched = status === "WATCHED";
  if (!status && !rating && !liked) return null;

  return (
    <span className="absolute right-2 top-2 flex flex-col items-center gap-1">
      {status === "PLANNED" && (
        <Mark
          label={t.card.onYourWatchlist}
          className="h-7 w-7 rounded-full bg-accent text-on-accent shadow-lg shadow-black/40"
        >
          <CheckIcon size={16} />
        </Mark>
      )}
      {(watched || liked || rating) && (
        <span className="flex min-h-7 w-7 flex-col items-center justify-center gap-1.5 rounded-full bg-zinc-950/80 py-1.5 shadow-lg shadow-black/40">
          {watched && (
            <Mark label={t.watched} className="text-emerald-400">
              <EyeIcon size={16} />
            </Mark>
          )}
          {liked && (
            <Mark label={t.card.liked}>
              <HeartIcon filled />
            </Mark>
          )}
          {/* White, so it isn't taken for the public score in the other corner. */}
          {rating && (
            <Mark label={t.card.yourRating(formatScore(rating, locale))} className="text-xs font-bold leading-4 text-white">
              <span aria-hidden>{formatScore(rating, locale)}</span>
            </Mark>
          )}
        </span>
      )}
    </span>
  );
}

function Mark({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <span title={label} className={`flex items-center justify-center ${className}`}>
      {children}
      <span className="sr-only">{`, ${label}`}</span>
    </span>
  );
}
