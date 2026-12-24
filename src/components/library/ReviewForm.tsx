"use client";

import { useActionState, useState } from "react";
import { deleteReview, saveReview } from "@/app/actions/library";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useText } from "@/components/i18n/LocaleProvider";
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
  const t = useText();
  const [state, action, pending] = useActionState(saveReview, undefined);
  const [text, setText] = useState(existing?.text ?? "");
  // The form remounts after each save (see UserActivityPanel), so an untouched
  // form with an existing review means the latest save went through.
  const [dirty, setDirty] = useState(false);
  // Mouse preview of a rating: boxes up to the hovered number light up softly.
  const [hovered, setHovered] = useState(0);
  const statusText = state?.message ?? (existing && !dirty ? t.review.saved : "");
  const statusOk = state ? state.ok : true;

  return (
    <div className="flex flex-col gap-3">
      <form action={action} onChange={() => setDirty(true)} className="flex flex-col gap-3">
        <input type="hidden" name="mediaType" value={mediaType} />
        <input type="hidden" name="tmdbId" value={tmdbId} />

        <fieldset aria-describedby={state?.fieldErrors?.rating ? "rating-error" : undefined}>
          <legend className="mb-2 text-sm font-medium">{t.review.rating}</legend>
          <div className="flex flex-wrap gap-1.5" onMouseLeave={() => setHovered(0)}>
            {RATINGS.map((n) => (
              <label key={n} className="cursor-pointer" onMouseEnter={() => setHovered(n)}>
                <input
                  type="radio"
                  name="rating"
                  value={n}
                  defaultChecked={existing?.rating === n}
                  className="peer sr-only"
                />
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-md border text-sm motion-safe:transition motion-safe:active:scale-90 peer-checked:border-accent peer-checked:bg-accent peer-checked:font-semibold peer-checked:text-on-accent peer-checked:motion-safe:animate-pop peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-checked:hover:bg-accent-hover ${
                    n <= hovered ? "border-accent bg-accent/20" : "border-line-strong hover:bg-surface-2"
                  }`}
                >
                  {n}
                </span>
              </label>
            ))}
          </div>
          {state?.fieldErrors?.rating && (
            <p id="rating-error" className="mt-1 text-sm text-danger">
              {state.fieldErrors.rating[0]}
            </p>
          )}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-text" className="text-sm font-medium">
            {t.review.review} <span className="font-normal text-muted">{t.optional}</span>
          </label>
          <textarea
            id="review-text"
            name="text"
            rows={3}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-describedby="review-text-count"
            className="rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-focus focus:ring-2 focus:ring-focus/40"
            placeholder={t.review.placeholder}
          />
          <p id="review-text-count" className="text-right text-xs text-muted">
            {text.length}/1000
          </p>
          {state?.fieldErrors?.text && <p className="text-sm text-danger">{state.fieldErrors.text[0]}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
          >
            {pending ? t.saving : existing ? t.review.update : t.review.save}
          </button>
          <p role="status" className={statusOk ? "text-sm text-success" : "text-sm text-danger"}>
            {pending ? "" : statusText}
          </p>
        </div>
        <p className="text-xs text-muted">{t.review.note}</p>
      </form>

      {existing && (
        <ConfirmButton
          action={deleteReview}
          fields={{ mediaType, tmdbId }}
          label={t.review.delete}
          question={t.review.deleteQuestion}
          className="self-start text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
        />
      )}
    </div>
  );
}
