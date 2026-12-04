"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { quickAdd } from "@/app/actions/library";
import type { MediaType } from "@/lib/tmdb/types";
import { libraryStore, useLibrary } from "./library-store";

// Add/remove logic shared by the poster card's "+" button and the hover
// preview. The list updates on screen at once (optimistic); the server's
// answer confirms it or undoes it. `bursts` counts successful adds, so the
// button can replay its "added" animation each time.
export function useQuickAdd(mediaType: MediaType, tmdbId: number, title: string) {
  const { ready, signedIn, items } = useLibrary();
  const [pending, startTransition] = useTransition();
  const [bursts, setBursts] = useState(0);
  const router = useRouter();
  const key = `${mediaType}-${tmdbId}`;
  const status = items[key] ?? null;

  function toggle() {
    if (pending || status === "WATCHED") return;
    if (!signedIn) {
      router.push("/login");
      return;
    }
    const add = status !== "PLANNED";
    libraryStore.set(key, add ? "PLANNED" : null);
    if (add) setBursts((n) => n + 1);
    startTransition(async () => {
      const result = await quickAdd({ mediaType, tmdbId, add });
      if (result.ok) {
        libraryStore.set(key, result.status);
        libraryStore.announce(add ? `Added ${title} to your watchlist.` : `Removed ${title} from your watchlist.`);
      } else {
        libraryStore.set(key, status); // undo
        if (result.reason === "signed-out") router.push("/login");
        else libraryStore.announce("Could not update your watchlist. Please try again.");
      }
    });
  }

  return { ready, signedIn, status, pending, toggle, bursts };
}
