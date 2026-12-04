"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { quickAdd } from "@/app/actions/library";
import type { MediaType } from "@/lib/tmdb/types";
import { libraryStore, useLibrary } from "./library-store";

// Round "+" button on a poster card: adds the title to "Want to watch" without
// opening its page; pressed again, it takes it off. Titles already watched get
// a small badge instead (changing that, and the review, is done on the details page).
//
// The label says what the click will do ("Add Dune to watchlist" / "Remove
// Dune from watchlist") and the result is announced by the live region in
// <LibrarySync>. Hidden until hover on devices with a mouse, but it shows when
// focused with the keyboard, on touch screens, and once the title is on the list.
export function QuickAddButton({ mediaType, tmdbId, title }: { mediaType: MediaType; tmdbId: number; title: string }) {
  const { ready, signedIn, items } = useLibrary();
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const key = `${mediaType}-${tmdbId}`;
  const status = items[key] ?? null;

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

  function onClick() {
    if (pending) return;
    if (!signedIn) {
      router.push("/login");
      return;
    }
    const add = !added;
    libraryStore.set(key, add ? "PLANNED" : null); // show the change right away
    startTransition(async () => {
      const result = await quickAdd({ mediaType, tmdbId, add });
      if (result.ok) {
        libraryStore.set(key, result.status);
        libraryStore.announce(add ? `Added ${title} to your watchlist.` : `Removed ${title} from your watchlist.`);
      } else {
        libraryStore.set(key, status); // undo
        if (result.reason === "signed-out") router.push("/login");
        else libraryStore.announce(`Could not update your watchlist. Please try again.`);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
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
      className={`${base} focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-wait ${
        added
          ? "bg-accent text-on-accent hover:bg-accent-hover"
          : "bg-zinc-950/70 text-white hover:bg-zinc-950/90 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
      }`}
    >
      {added ? <CheckIcon /> : <PlusIcon />}
    </button>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
