"use client";

import { useId, useState } from "react";
import { useLocale, useText } from "@/components/i18n/LocaleProvider";
import { formatScore } from "@/lib/i18n/config";

const STARS = 10;

// Ten stars that fill up to the pointer, in half steps: the left half of the
// seventh star is 6.5, its right half 7. Clicking keeps the rating; on a touch
// screen a tap or a sideways slide does the same.
//
// Underneath is a hidden range input, so the keyboard (arrow keys,
// Home, End) and screen readers get a normal slider. 0 means "not rated yet".
export function StarRating({
  value,
  onChange,
}: {
  value: number | null;
  /** `byKeyboard`: one of possibly many small steps, not a final choice. */
  onChange: (value: number | null, byKeyboard: boolean) => void;
}) {
  const t = useText();
  const locale = useLocale();
  const id = useId();
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value ?? 0;

  function ratingAt(event: React.PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const halves = Math.ceil(((event.clientX - left) / width) * STARS * 2);
    return Math.min(Math.max(halves, 1), STARS * 2) / 2;
  }

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {t.review.rating}
      </label>
      <div className="relative flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={0}
          max={STARS}
          step={0.5}
          value={value ?? 0}
          onChange={(event) => onChange(Number(event.target.value) || null, true)}
          aria-valuetext={value ? t.review.outOf(formatScore(value, locale)) : t.review.notRated}
          className="peer sr-only"
        />
        <div
          aria-hidden
          data-stars
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setPreview(ratingAt(event));
          }}
          onPointerMove={(event) => setPreview(ratingAt(event))}
          onPointerUp={(event) => {
            if (event.button !== 0) return;
            onChange(ratingAt(event), false);
            if (event.pointerType !== "mouse") setPreview(null);
          }}
          onPointerLeave={() => setPreview(null)}
          // The browser took over the touch, e.g. to scroll the page: nothing was chosen.
          onPointerCancel={() => setPreview(null)}
          className="relative w-full max-w-80 cursor-pointer touch-pan-y select-none rounded-md peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-4 peer-focus-visible:ring-offset-background"
        >
          <Stars className="fill-surface-2 stroke-line-strong" />
          {/* The same stars in amber on top, cut off at the rating. */}
          <Stars
            className="absolute inset-0 fill-accent stroke-accent motion-safe:transition-[clip-path] motion-safe:duration-100"
            style={{ clipPath: `inset(0 ${100 - (shown / STARS) * 100}% 0 0)` }}
          />
        </div>
        <span aria-hidden className="w-14 shrink-0 whitespace-nowrap text-sm text-muted">
          {shown ? (
            <>
              <span className="text-lg font-semibold text-accent-text">{formatScore(shown, locale)}</span>/{STARS}
            </>
          ) : (
            `–/${STARS}`
          )}
        </span>
        {value !== null && (
          <button
            type="button"
            aria-label={t.review.clearRating}
            title={t.review.clearRating}
            onClick={() => onChange(null, false)}
            className="-ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-foreground"
          >
            <span aria-hidden>×</span>
          </button>
        )}
      </div>
    </div>
  );
}

function Stars({ className, style }: { className: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox={`0 0 ${STARS * 24} 24`} strokeWidth="1.2" strokeLinejoin="round" className={`block w-full ${className}`} style={style}>
      {Array.from({ length: STARS }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i * 24} 0)`}
          d="m12 17.5 6 3.6-1.6-6.8 5.3-4.6-7-.6L12 2.7 9.3 9.1l-7 .6 5.3 4.6L6 21.1z"
        />
      ))}
    </svg>
  );
}
