"use client";

import { useSyncExternalStore } from "react";

// The signed-in user's list, shared by every quick-add button on the page.
//
// Poster cards are cached and identical for everyone, so they can't contain
// the user's own data. Instead the header (which reads the session anyway)
// sends the list once through <LibrarySync>, and the buttons read it from
// here. Clicks update it straight away (optimistic), and the server's answer
// confirms or corrects it.

export type ListStatus = "PLANNED" | "WATCHED";
/** The user's own rating and heart for a title. */
export type Mark = { rating?: number; liked?: true };

type State = {
  /** False until the header has streamed in; buttons wait for it. */
  ready: boolean;
  signedIn: boolean;
  items: Record<string, ListStatus>;
  marks: Record<string, Mark>;
  /** Short text for the screen-reader live region ("Added Dune…"). */
  announcement: string;
};

let state: State = { ready: false, signedIn: false, items: {}, marks: {}, announcement: "" };
const listeners = new Set<() => void>();

function emit(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export const libraryStore = {
  /** Replace everything with the server's view (on load, after login/logout and after changes). */
  sync(signedIn: boolean, items: Record<string, ListStatus>, marks: Record<string, Mark>) {
    emit({ ready: true, signedIn, items, marks });
  },
  set(key: string, status: ListStatus | null) {
    const items = { ...state.items };
    if (status) items[key] = status;
    else delete items[key];
    emit({ items });
  },
  announce(text: string) {
    emit({ announcement: text });
  },
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const serverState: State = { ready: false, signedIn: false, items: {}, marks: {}, announcement: "" };

export function useLibrary() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}
