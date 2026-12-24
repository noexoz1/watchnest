import { Avatar } from "@/components/profile/Avatar";
import { getTitleReviews } from "@/lib/data/library";
import { formatDate, formatRating } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { shownName } from "@/lib/profile";
import type { MediaType } from "@/lib/tmdb/types";

// Reviews written by WatchNest users. Rendered inside <Suspense>.
export async function TitleReviews({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const { reviews, count, average } = await getTitleReviews(mediaType, tmdbId);
  const [locale, t] = await Promise.all([getLocale(), getText()]);

  if (count === 0) {
    return <p className="text-sm text-muted">{t.reviews.none}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-subtle">
        <span className="font-semibold text-accent-text">★ {formatRating(average ?? 0, locale)}</span>{" "}
        {t.reviews.average(count)}
      </p>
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
              <span className="font-semibold text-accent-text">★ {review.rating}/10</span>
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
