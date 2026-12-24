import { AuthLink } from "@/components/auth/AuthLink";
import { getCurrentUser } from "@/lib/auth/session";
import { AddToLists } from "@/components/lists/AddToLists";
import { getUserEntry } from "@/lib/data/library";
import { getListsForTitle } from "@/lib/data/lists";
import { getText } from "@/lib/i18n/server";
import { shownName } from "@/lib/profile";
import { LikeButton } from "./LikeButton";
import { RatingControl } from "./RatingControl";
import { ReviewComposer, type ComposerTitle } from "./ReviewComposer";
import { WatchlistControls } from "./WatchlistControls";

// Reads the session, so it must be rendered inside <Suspense>.
export async function UserActivityPanel({ title }: { title: ComposerTitle }) {
  const { mediaType, tmdbId } = title;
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
      <div className="flex flex-wrap gap-2">
        <WatchlistControls mediaType={mediaType} tmdbId={tmdbId} status={entry.status} />
        <LikeButton mediaType={mediaType} tmdbId={tmdbId} liked={entry.liked} />
      </div>
      <AddToLists mediaType={mediaType} tmdbId={tmdbId} lists={lists} />
      <RatingControl mediaType={mediaType} tmdbId={tmdbId} rating={entry.review?.rating ?? null} />
      <ReviewComposer
        title={title}
        author={{ name: shownName(user), color: user.avatarColor, photo: user.photo }}
        saved={{ text: entry.review?.text ?? "", rating: entry.review?.rating ?? null, liked: entry.liked }}
      />
    </div>
  );
}
