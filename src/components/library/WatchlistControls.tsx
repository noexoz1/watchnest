"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { updateWatchStatus } from "@/app/actions/library";
import { useText } from "@/components/i18n/LocaleProvider";
import type { MediaType } from "@/lib/tmdb/types";

type Status = "PLANNED" | "WATCHED" | null;

// A normal <form> posting to a Server Action, so it also works without JavaScript.
export function WatchlistControls({
  mediaType,
  tmdbId,
  status,
}: {
  mediaType: MediaType;
  tmdbId: number;
  status: Status;
}) {
  const t = useText();
  // Counts status changes after the first render, so the check mark of the
  // newly selected button pops (React's "previous value in state" pattern).
  const [prevStatus, setPrevStatus] = useState(status);
  const [changes, setChanges] = useState(0);
  if (status !== prevStatus) {
    setPrevStatus(status);
    setChanges(changes + 1);
  }
  const check = (
    <span key={changes} aria-hidden className={changes > 0 ? "inline-block motion-safe:animate-pop" : "inline-block"}>
      ✓
    </span>
  );

  return (
    <form action={updateWatchStatus} className="flex flex-wrap gap-2">
      <input type="hidden" name="mediaType" value={mediaType} />
      <input type="hidden" name="tmdbId" value={tmdbId} />
      <StatusButton value={status === "PLANNED" ? "REMOVE" : "PLANNED"} active={status === "PLANNED"}>
        {status === "PLANNED" ? <>{check} {t.card.onYourWatchlist}</> : `+ ${t.watch.want}`}
      </StatusButton>
      <StatusButton value={status === "WATCHED" ? "REMOVE" : "WATCHED"} active={status === "WATCHED"}>
        {status === "WATCHED" ? <>{check} {t.watched}</> : t.watch.markWatched}
      </StatusButton>
    </form>
  );
}

function StatusButton({
  value,
  active,
  children,
}: {
  value: string;
  active: boolean;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="status"
      value={value}
      disabled={pending}
      aria-pressed={active}
      className={
        "motion-safe:transition motion-safe:active:scale-95 " +
        (active
          ? "rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
          : "rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2 disabled:opacity-60")
      }
    >
      {children}
    </button>
  );
}
