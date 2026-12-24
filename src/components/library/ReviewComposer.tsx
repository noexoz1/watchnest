"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { deleteReview, saveReview } from "@/app/actions/library";
import { useText } from "@/components/i18n/LocaleProvider";
import { Avatar } from "@/components/profile/Avatar";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import type { MediaType } from "@/lib/tmdb/types";
import { REVIEW_MAX } from "@/lib/validation/library";
import { HeartIcon } from "./HeartIcon";
import { StarRating } from "./StarRating";
import { WRITE_REVIEW_EVENT } from "./WriteReviewButton";

type Values = { text: string; rating: number | null; liked: boolean };

export type ComposerTitle = {
  mediaType: MediaType;
  tmdbId: number;
  title: string;
  titleLang: string;
  year: string | null;
  poster: string | null;
};

// The user's own review on a title's page, and the window it is written in: a
// quiet page of its own over the darkened site, with the stars and the heart at
// hand. A native <dialog>, so the browser keeps keyboard focus inside, closes it
// on Escape and puts focus back afterwards.
export function ReviewComposer({
  title,
  author,
  saved,
}: {
  title: ComposerTitle;
  author: { name: string; color: string; photo: { id: string } | null };
  saved: Values;
}) {
  const t = useText();
  const { mediaType, tmdbId } = title;
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  // Only what was changed here, on top of what is saved. It survives closing the
  // window, so a stray click or Escape never loses someone's writing.
  const [draft, setDraft] = useState<Partial<Values>>({});
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const values = { ...saved, ...draft };
  const hasReview = saved.text !== "" || saved.rating !== null;

  useEffect(() => {
    const onOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail === `${mediaType}-${tmdbId}`) setOpen(true);
    };
    window.addEventListener(WRITE_REVIEW_EVENT, onOpen);
    return () => window.removeEventListener(WRITE_REVIEW_EVENT, onOpen);
  }, [mediaType, tmdbId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    const field = textRef.current;
    field?.focus();
    field?.setSelectionRange(field.value.length, field.value.length);
    return () => dialog.close();
  }, [open]);

  function change(next: Partial<Values>) {
    setDraft((current) => ({ ...current, ...next }));
    setError(null);
  }

  function finish(message: string) {
    setDraft({});
    setStatus(message);
    setOpen(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const result = await saveReview({ mediaType, tmdbId, ...values });
      if (result.ok) finish(result.message);
      else setError(result.message);
    } catch {
      setError(t.review.failed);
    }
    setSaving(false);
  }

  async function remove(formData: FormData) {
    try {
      await deleteReview(formData);
      finish(t.review.deleted);
    } catch {
      setError(t.review.failed);
    }
  }

  return (
    <div>
      {saved.text && (
        <blockquote className="mb-3 line-clamp-3 whitespace-pre-line border-l-2 border-accent pl-3 text-sm text-subtle">
          {saved.text}
        </blockquote>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            setStatus("");
            setOpen(true);
          }}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover motion-safe:transition motion-safe:active:scale-95"
        >
          {draft.text ? t.review.continue : saved.text ? t.review.edit : t.review.write}
        </button>
        <p role="status" className="text-sm text-success">
          {status}
        </p>
      </div>

      <dialog
        ref={dialogRef}
        data-composer
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        // The dialog has no padding, so a press on the element itself is on the dark area around it.
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="m-auto max-h-[calc(100dvh-1rem)] w-[min(44rem,calc(100vw-1rem))] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-foreground shadow-2xl shadow-black/60 backdrop:bg-black/80 backdrop:backdrop-blur-sm open:motion-safe:animate-fade-up open:motion-safe:[animation-duration:0.3s]"
      >
        {open && (
          <div className="p-5 sm:p-8">
            <form onSubmit={submit}>
              <div className="flex items-start gap-4">
                {title.poster && (
                  <Image
                    src={title.poster}
                    alt=""
                    width={64}
                    height={96}
                    className="aspect-[2/3] w-14 shrink-0 rounded-md object-cover shadow-lg sm:w-16"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h2 id={`${id}-title`} className="font-display text-3xl leading-none tracking-wide sm:text-4xl">
                    <span className="sr-only">{t.review.review}: </span>
                    <span lang={title.titleLang}>{title.title}</span>
                    {title.year && <span className="text-muted"> {title.year}</span>}
                  </h2>
                  <p className="mt-3 flex items-center gap-2 text-sm text-subtle">
                    <Avatar name={author.name} color={author.color} photo={author.photo} size="sm" />
                    <span className="truncate">{t.review.by(author.name)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={t.review.close}
                  onClick={() => setOpen(false)}
                  className="-mr-2 -mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xl leading-none text-muted hover:bg-surface-2 hover:text-foreground"
                >
                  <span aria-hidden>×</span>
                </button>
              </div>

              <textarea
                ref={textRef}
                aria-label={t.review.review}
                aria-describedby={`${id}-count`}
                rows={9}
                maxLength={REVIEW_MAX}
                value={values.text}
                onChange={(event) => change({ text: event.target.value })}
                placeholder={t.review.placeholder}
                className="mt-6 block min-h-36 w-full resize-y rounded-lg border border-line-strong bg-background px-4 py-3 text-base leading-relaxed outline-none placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/40 sm:text-lg sm:leading-relaxed"
              />
              <p id={`${id}-count`} className="mt-1 text-right text-xs text-muted">
                {values.text.length}/{REVIEW_MAX}
              </p>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                <div className="min-w-0 flex-[1_1_20rem]">
                  <StarRating value={values.rating} onChange={(rating) => change({ rating })} />
                </div>
                <button
                  type="button"
                  aria-pressed={values.liked}
                  onClick={() => change({ liked: !values.liked })}
                  className={`flex items-center gap-2 rounded-md border px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95 ${
                    values.liked ? "border-rose-500" : "border-line-strong"
                  }`}
                >
                  <HeartIcon filled={values.liked} animate={draft.liked !== undefined} />
                  {t.like}
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
                <p role="alert" className="mr-auto text-sm text-danger">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  // Not `disabled`: that would drop keyboard focus while saving.
                  aria-disabled={saving}
                  className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover aria-disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
                >
                  {saving ? t.saving : saved.text ? t.review.update : t.review.publish}
                </button>
              </div>
              <p className="mt-3 text-right text-xs text-muted">{t.review.publicNote}</p>
            </form>
            {hasReview && (
              <div className="mt-2">
                <ConfirmButton
                  action={remove}
                  fields={{ mediaType, tmdbId }}
                  label={t.review.delete}
                  question={t.review.deleteQuestion}
                  className="text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
                />
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
