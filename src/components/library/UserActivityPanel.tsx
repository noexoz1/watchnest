import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserEntry } from "@/lib/data/library";
import type { MediaType } from "@/lib/tmdb/types";
import { ReviewForm } from "./ReviewForm";
import { WatchlistControls } from "./WatchlistControls";

// Reads the session, so it must be rendered inside <Suspense>.
export async function UserActivityPanel({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <p className="text-sm text-subtle">
        <Link href="/login" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
          Log in
        </Link>{" "}
        to add this title to your watchlist and rate it.
      </p>
    );
  }

  const entry = await getUserEntry(user.id, mediaType, tmdbId);

  return (
    <div className="flex flex-col gap-6">
      <WatchlistControls mediaType={mediaType} tmdbId={tmdbId} status={entry.status} />
      {/* The key resets the form after the saved review changes or is deleted. */}
      <ReviewForm
        key={entry.review ? `${entry.review.rating}:${entry.review.text}` : "new"}
        mediaType={mediaType}
        tmdbId={tmdbId}
        existing={entry.review}
      />
    </div>
  );
}
