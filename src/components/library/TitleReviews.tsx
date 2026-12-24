import { AuthLink } from "@/components/auth/AuthLink";
import { Avatar } from "@/components/profile/Avatar";
import { getCurrentUser } from "@/lib/auth/session";
import { getTitleReviews, getUserEntry } from "@/lib/data/library";
import { formatDate, formatRating, formatScore } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { shownName } from "@/lib/profile";
import type { MediaType } from "@/lib/tmdb/types";
import { HeartIcon } from "./HeartIcon";
import { WriteReviewButton } from "./WriteReviewButton";

// Reviews written by WatchNest users. Rendered inside <Suspense>.
export async function TitleReviews({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const { reviews, count, rated, average } = await getTitleReviews(mediaType, tmdbId);
  const [locale, t] = await Promise.all([getLocale(), getText()]);

  const write = <WriteReview mediaType={mediaType} tmdbId={tmdbId} />;

  if (count === 0) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-muted">{t.reviews.none}</p>
        {write}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-subtle">
          {average !== null && (
            <>
              <span className="font-semibold text-accent-text">★ {formatRating(average, locale)}</span>{" "}
              {t.reviews.average(rated)}
            </>
          )}
        </p>
        {write}
      </div>
      <ul className="flex flex-col gap-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-lg border border-line bg-surface/60 p-4">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar name={shownName(review.user)} color={review.user.avatarColor} photo={review.user.photo} size="sm" />
                <span className="truncate font-medium">{shownName(review.user)}</span>
                {/* The unique username, so two people can't pass as each other with the same display name. */}
                {review.user.displayName && (
                  <span className="truncate text-xs text-muted">@{review.user.username}</span>
                )}
              </span>
              <span className="flex shrink-0 items-center gap-2 font-semibold text-accent-text">
                {/* Nothing is shown without a like: not pressing the heart doesn't mean disliking. */}
                {review.user.likes.length > 0 && (
                  <span title={t.reviews.liked}>
                    <HeartIcon filled />
                    <span className="sr-only">{t.reviews.liked}</span>
                  </span>
                )}
                {review.rating !== null && <span>★ {formatScore(review.rating, locale)}/10</span>}
              </span>
            </div>
            {/* React escapes this text, so HTML or scripts in a review are shown as plain text (XSS protection). */}
            {review.text && <p className="mt-2 whitespace-pre-line text-sm text-subtle">{review.text}</p>}
            <p className="mt-2 text-xs text-muted">
              <time dateTime={review.updatedAt.toISOString()}>
                {formatDate(review.updatedAt, locale, "short")}
              </time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function WriteReview({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const [user, t] = await Promise.all([getCurrentUser(), getText()]);
  if (!user) {
    return (
      <AuthLink href="/login" className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2">
        {t.reviews.logIn}
      </AuthLink>
    );
  }
  const { review } = await getUserEntry(user.id, mediaType, tmdbId);
  return (
    <WriteReviewButton mediaType={mediaType} tmdbId={tmdbId}>
      {review?.text ? t.reviews.edit : t.reviews.write}
    </WriteReviewButton>
  );
}
