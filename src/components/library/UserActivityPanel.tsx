import { AuthLink } from "@/components/auth/AuthLink";
import { getCurrentUser } from "@/lib/auth/session";
import { AddToLists } from "@/components/lists/AddToLists";
import { getUserEntry } from "@/lib/data/library";
import { getListsForTitle } from "@/lib/data/lists";
import { getText } from "@/lib/i18n/server";
import type { MediaType } from "@/lib/tmdb/types";
import { ReviewForm } from "./ReviewForm";
import { WatchlistControls } from "./WatchlistControls";

// Reads the session, so it must be rendered inside <Suspense>.
export async function UserActivityPanel({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const user = await getCurrentUser();

  if (!user) {
    const t = await getText();
    return (
      <p className="text-sm text-subtle">
        <AuthLink href="/login" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
          {t.logIn}
        </AuthLink>{" "}
        {t.details.logInRest}
      </p>
    );
  }

  const [entry, lists] = await Promise.all([
    getUserEntry(user.id, mediaType, tmdbId),
    getListsForTitle(user.id, mediaType, tmdbId),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <WatchlistControls mediaType={mediaType} tmdbId={tmdbId} status={entry.status} />
      <AddToLists mediaType={mediaType} tmdbId={tmdbId} lists={lists} />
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
