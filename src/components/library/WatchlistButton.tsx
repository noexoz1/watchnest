"use client";

import { useText } from "@/components/i18n/LocaleProvider";
import type { MediaType } from "@/lib/tmdb/types";
import { CheckIcon, PlusIcon } from "./icons";
import { useQuickAdd } from "./useQuickAdd";

/** Adds one title to the watchlist, or takes it off again. Visitors go to the login page. */
export function WatchlistButton({
  mediaType,
  tmdbId,
  title,
  className,
}: {
  mediaType: MediaType;
  tmdbId: number;
  title: string;
  className: string;
}) {
  const t = useText();
  const { ready, status, pending, toggle } = useQuickAdd(mediaType, tmdbId, title);
  if (status === "WATCHED") {
    return (
      <span className="inline-flex min-h-11 items-center gap-2 px-2 text-subtle">
        <CheckIcon size={18} />
        {t.watched}
      </span>
    );
  }
  const added = status === "PLANNED";
  return (
    <button type="button" onClick={toggle} disabled={!ready || pending} aria-pressed={added} className={`relative ${className}`}>
      {added ? <CheckIcon size={18} className="text-accent-text" /> : <PlusIcon size={18} />}
      {added ? t.card.onWatchlist : t.card.addToWatchlist}
      {/* Several of these can be on one page. (The button is `relative` so that this
          hidden text scrolls along in a row instead of widening the page.) */}
      <span className="sr-only">: {title}</span>
    </button>
  );
}
