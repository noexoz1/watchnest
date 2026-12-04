"use client";

import type { MediaType } from "@/lib/tmdb/types";
import { CheckIcon, EyeIcon, PlusIcon } from "./icons";
import { useQuickAdd } from "./useQuickAdd";

// Round "+" button on a poster card: adds the title to "Want to watch" without
// opening its page; pressed again, it takes it off. Titles already watched get
// a small badge instead (changing that, and the review, is done on the details page).
//
// The label says what the click will do ("Add Dune to watchlist" / "Remove
// Dune from watchlist") and the result is announced by the live region in
// <LibrarySync>. Hidden until hover on devices with a mouse, but it shows when
// focused with the keyboard, on touch screens, and once the title is on the list.
export function QuickAddButton({ mediaType, tmdbId, title }: { mediaType: MediaType; tmdbId: number; title: string }) {
  const { ready, signedIn, status, pending, toggle, bursts } = useQuickAdd(mediaType, tmdbId, title);
  if (!ready) return null;

  const base =
    "absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-lg shadow-black/40 backdrop-blur-sm motion-safe:transition motion-safe:group-hover/card:-translate-y-1.5";

  if (status === "WATCHED") {
    return (
      <span className={`${base} bg-zinc-950/80 text-emerald-400`} title="Watched">
        <EyeIcon />
        <span className="sr-only">You watched {title}</span>
      </span>
    );
  }

  const added = status === "PLANNED";

  return (
    <button
      type="button"
      onClick={toggle}
      // Not `disabled`: that would drop keyboard focus from the button mid-click.
      aria-disabled={pending}
      aria-label={
        !signedIn
          ? `Log in to add ${title} to your watchlist`
          : added
            ? `Remove ${title} from watchlist`
            : `Add ${title} to watchlist`
      }
      title={added ? "On your watchlist" : "Add to watchlist"}
      className={`${base} focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-wait motion-safe:active:scale-90 ${
        added
          ? "bg-accent text-on-accent hover:bg-accent-hover"
          : "bg-zinc-950/70 text-white hover:bg-zinc-950/90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
      }`}
    >
      {/* After an add: the check pops in and a ring spreads out (keys replay it). */}
      {added && bursts > 0 && (
        <span key={bursts} aria-hidden className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ring" />
      )}
      {added ? (
        <CheckIcon key={bursts} className={bursts > 0 ? "relative motion-safe:animate-pop" : "relative"} />
      ) : (
        <PlusIcon />
      )}
    </button>
  );
}
