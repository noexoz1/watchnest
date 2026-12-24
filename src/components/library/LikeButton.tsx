"use client";

import { useOptimistic, useState } from "react";
import { setLiked } from "@/app/actions/library";
import { useText } from "@/components/i18n/LocaleProvider";
import type { MediaType } from "@/lib/tmdb/types";
import { HeartIcon } from "./HeartIcon";

// The heart. Separate from the watchlist and the rating: liking a title
// changes neither. It fills at once; the server's answer confirms or undoes it.
export function LikeButton({ mediaType, tmdbId, liked }: { mediaType: MediaType; tmdbId: number; liked: boolean }) {
  const t = useText();
  const [shown, setShown] = useOptimistic(liked);
  const [clicked, setClicked] = useState(false); // no animation on page load

  async function toggle(formData: FormData) {
    setClicked(true);
    setShown(!shown);
    await setLiked(formData);
  }

  return (
    <form action={toggle}>
      <input type="hidden" name="mediaType" value={mediaType} />
      <input type="hidden" name="tmdbId" value={tmdbId} />
      <input type="hidden" name="liked" value={shown ? "no" : "yes"} />
      <button
        type="submit"
        aria-pressed={shown}
        className={`flex items-center gap-2 rounded-md border px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95 ${
          shown ? "border-rose-500" : "border-line-strong"
        }`}
      >
        <HeartIcon filled={shown} animate={clicked} />
        {t.like}
      </button>
    </form>
  );
}
