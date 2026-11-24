"use client";

import { useActionState, useState } from "react";
import { deleteReview, saveReview } from "@/app/actions/library";
import type { MediaType } from "@/lib/tmdb/types";

const RATINGS = Array.from({ length: 10 }, (_, i) => i + 1);

export function ReviewForm({
  mediaType,
  tmdbId,
  existing,
}: {
  mediaType: MediaType;
  tmdbId: number;
  existing: { rating: number; text: string | null } | null;
}) {
  const [state, action, pending] = useActionState(saveReview, undefined);
  const [text, setText] = useState(existing?.text ?? "");
  // The form remounts after each save (see UserActivityPanel), so an untouched
  // form with an existing review means the latest save went through.
  const [dirty, setDirty] = useState(false);
  const statusText = state?.message ?? (existing && !dirty ? "✓ Saved" : "");
  const statusOk = state ? state.ok : true;

  return (
    <div className="flex flex-col gap-3">
      <form action={action} onChange={() => setDirty(true)} className="flex flex-col gap-3">
        <input type="hidden" name="mediaType" value={mediaType} />
        <input type="hidden" name="tmdbId" value={tmdbId} />

        <fieldset aria-describedby={state?.fieldErrors?.rating ? "rating-error" : undefined}>
          <legend className="mb-2 text-sm font-medium">Your rating</legend>
          <div className="flex flex-wrap gap-1.5">
            {RATINGS.map((n) => (
              <label key={n} className="cursor-pointer">
                <input
                  type="radio"
                  name="rating"
                  value={n}
                  defaultChecked={existing?.rating === n}
                  className="peer sr-only"
                />
                <span className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-700 text-sm peer-checked:border-amber-400 peer-checked:bg-amber-400 peer-checked:font-semibold peer-checked:text-zinc-950 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-400 hover:bg-zinc-800 peer-checked:hover:bg-amber-300">
                  {n}
                </span>
              </label>
            ))}
          </div>
          {state?.fieldErrors?.rating && (
            <p id="rating-error" className="mt-1 text-sm text-red-400">
              {state.fieldErrors.rating[0]}
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-text" className="text-sm font-medium">
            Review <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <textarea
            id="review-text"
            name="text"
            rows={3}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-describedby="review-text-count"
            className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/40"
            placeholder="What did you think?"
          />
          <p id="review-text-count" className="text-right text-xs text-zinc-500">
            {text.length}/1000
          </p>
          {state?.fieldErrors?.text && <p className="text-sm text-red-400">{state.fieldErrors.text[0]}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-amber-400 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-amber-300 disabled:opacity-60"
          >
            {pending ? "Saving…" : existing ? "Update review" : "Save review"}
          </button>
          <p role="status" className={statusOk ? "text-sm text-green-400" : "text-sm text-red-400"}>
            {pending ? "" : statusText}
          </p>
        </div>
        <p className="text-xs text-zinc-500">Rating a title also marks it as watched.</p>
      </form>

      {existing && (
        <form action={deleteReview}>
          <input type="hidden" name="mediaType" value={mediaType} />
          <input type="hidden" name="tmdbId" value={tmdbId} />
          <button type="submit" className="text-sm text-zinc-400 underline-offset-4 hover:text-red-400 hover:underline">
            Delete my review
          </button>
        </form>
      )}
    </div>
  );
}
