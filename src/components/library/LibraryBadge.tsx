"use client";

import type { MediaType } from "@/lib/tmdb/types";
import { useText } from "@/components/i18n/LocaleProvider";
import { CheckIcon, EyeIcon } from "./icons";
import { useLibrary } from "./library-store";

// Small badge on a poster card showing that the title is already on your list:
// a check for "Want to watch", an eye for "Watched". It is not a button.
// Adding is done in the hover preview or on the details page, so nothing on
// the card looks clickable apart from the card itself.
//
// It sits inside the card's link, so its hidden text becomes part of the
// link's name for screen readers ("... On your watchlist").
export function LibraryBadge({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const t = useText();
  const { ready, items } = useLibrary();
  const status = ready ? items[`${mediaType}-${tmdbId}`] : undefined;
  if (!status) return null;

  const watched = status === "WATCHED";
  const label = watched ? t.watched : t.card.onYourWatchlist;
  return (
    <span
      title={label}
      className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full shadow-lg shadow-black/40 ${
        watched ? "bg-zinc-950/80 text-emerald-400" : "bg-accent text-on-accent"
      }`}
    >
      {watched ? <EyeIcon size={16} /> : <CheckIcon size={16} />}
      <span className="sr-only">{`, ${label}`}</span>
    </span>
  );
}
