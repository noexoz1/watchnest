"use client";

import { useFormStatus } from "react-dom";
import { updateWatchStatus } from "@/app/actions/library";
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
  return (
    <form action={updateWatchStatus} className="flex flex-wrap gap-2">
      <input type="hidden" name="mediaType" value={mediaType} />
      <input type="hidden" name="tmdbId" value={tmdbId} />
      <StatusButton value={status === "PLANNED" ? "REMOVE" : "PLANNED"} active={status === "PLANNED"}>
        {status === "PLANNED" ? "✓ On your watchlist" : "+ Want to watch"}
      </StatusButton>
      <StatusButton value={status === "WATCHED" ? "REMOVE" : "WATCHED"} active={status === "WATCHED"}>
        {status === "WATCHED" ? "✓ Watched" : "Mark as watched"}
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
        active
          ? "rounded-md bg-amber-400 px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-amber-300 disabled:opacity-60"
          : "rounded-md border border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-800 disabled:opacity-60"
      }
    >
      {children}
    </button>
  );
}
