import { ViewTransition } from "react";

// Crossfades a list when the same page shows a different selection (another
// sort order, tab or page number). Changing `listKey` makes React treat the old
// and new list as one leaving and one arriving, which plays .grid-exit and
// .grid-enter (globals.css). Posters found in both lists glide to their new place.
export function ListTransition({ listKey, children }: { listKey: string; children: React.ReactNode }) {
  return (
    <ViewTransition key={listKey} enter="grid-enter" exit="grid-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
