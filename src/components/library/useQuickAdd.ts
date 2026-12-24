"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { quickAdd } from "@/app/actions/library";
import { useLocale, useText } from "@/components/i18n/LocaleProvider";
import { authHref } from "@/lib/auth/next-path";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { MediaType } from "@/lib/tmdb/types";
import { libraryStore, useLibrary } from "./library-store";

// Read when clicked, not while rendering, so cards don't depend on the URL.
const loginHref = (locale: Locale) =>
  localePath(authHref("/login", window.location.pathname + window.location.search), locale);

// Add/remove logic for the hover preview's watchlist button. The list updates on screen at once (optimistic); the server's
// answer confirms it or undoes it. `bursts` counts successful adds, so the
// button can replay its "added" animation each time.
export function useQuickAdd(mediaType: MediaType, tmdbId: number, title: string) {
  const locale = useLocale();
  const t = useText();
  const { ready, signedIn, items } = useLibrary();
  const [pending, startTransition] = useTransition();
  const [bursts, setBursts] = useState(0);
  const router = useRouter();
  const key = `${mediaType}-${tmdbId}`;
  const status = items[key] ?? null;

  function toggle() {
    if (pending || status === "WATCHED") return;
    if (!signedIn) {
      router.push(loginHref(locale));
      return;
    }
    const add = status !== "PLANNED";
    libraryStore.set(key, add ? "PLANNED" : null);
    if (add) setBursts((n) => n + 1);
    startTransition(async () => {
      const result = await quickAdd({ mediaType, tmdbId, add });
      if (result.ok) {
        libraryStore.set(key, result.status);
        libraryStore.announce(add ? t.card.added(title) : t.card.removed(title));
      } else {
        libraryStore.set(key, status); // undo
        if (result.reason === "signed-out") router.push(loginHref(locale));
        else libraryStore.announce(t.card.failed);
      }
    });
  }

  return { ready, signedIn, status, pending, toggle, bursts };
}
