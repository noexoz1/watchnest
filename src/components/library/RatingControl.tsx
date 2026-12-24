"use client";

import { useEffect, useRef, useState } from "react";
import { rateTitle } from "@/app/actions/library";
import { useText } from "@/components/i18n/LocaleProvider";
import type { MediaType } from "@/lib/tmdb/types";
import { StarRating } from "./StarRating";

const KEYBOARD_PAUSE_MS = 700;

// The stars on a title's page: a click saves at once, no button needed.
export function RatingControl({
  mediaType,
  tmdbId,
  rating,
}: {
  mediaType: MediaType;
  tmdbId: number;
  rating: number | null;
}) {
  const t = useText();
  // The user's choice, shown until the page itself brings the saved rating.
  const [chosen, setChosen] = useState<{ rating: number | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const [previous, setPrevious] = useState(rating);
  if (rating !== previous) {
    setPrevious(rating);
    if (!saving) setChosen(null);
  }
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function save(next: number | null) {
    const id = ++latest.current;
    let ok = false;
    try {
      ok = await rateTitle({ mediaType, tmdbId, rating: next });
    } catch {
      // No connection: handled like a refusal below.
    }
    if (id !== latest.current) return; // a newer choice is on its way
    setSaving(false);
    if (!ok) setChosen(null); // back to what is saved
    setStatus(ok ? { ok, text: next ? t.review.ratingSaved : t.review.ratingRemoved } : { ok, text: t.review.failed });
  }

  function change(next: number | null, byKeyboard: boolean) {
    setChosen({ rating: next });
    setSaving(true);
    setStatus(null);
    clearTimeout(timer.current);
    // Arrow keys pass through every half star; save when they stop.
    if (byKeyboard) timer.current = setTimeout(() => save(next), KEYBOARD_PAUSE_MS);
    else save(next);
  }

  return (
    <div>
      <StarRating value={chosen ? chosen.rating : rating} onChange={change} />
      <p className="mt-1 text-xs text-muted">{t.review.note}</p>
      <p role="status" className={`text-sm ${status?.ok ? "text-success" : "text-danger"}`}>
        {status?.text}
      </p>
    </div>
  );
}
