"use client";

import type { MediaType } from "@/lib/tmdb/types";

export const WRITE_REVIEW_EVENT = "watchnest:write-review";

// Opens the review window from the reviews section. The window itself lives in
// the "Your list & rating" box (ReviewComposer), so a page has only one of them
// and one draft; an event connects the two.
export function WriteReviewButton({
  mediaType,
  tmdbId,
  children,
}: {
  mediaType: MediaType;
  tmdbId: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => window.dispatchEvent(new CustomEvent(WRITE_REVIEW_EVENT, { detail: `${mediaType}-${tmdbId}` }))}
      className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover motion-safe:transition motion-safe:active:scale-95"
    >
      {children}
    </button>
  );
}
