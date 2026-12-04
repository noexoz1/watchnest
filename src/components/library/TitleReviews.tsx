import { Avatar } from "@/components/profile/Avatar";
import { getTitleReviews } from "@/lib/data/library";
import { shownName } from "@/lib/profile";
import type { MediaType } from "@/lib/tmdb/types";

// Reviews written by WatchNest users. Rendered inside <Suspense>.
export async function TitleReviews({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const { reviews, count, average } = await getTitleReviews(mediaType, tmdbId);

  if (count === 0) {
    return <p className="text-sm text-muted">No reviews from WatchNest users yet. Be the first!</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-subtle">
        <span className="font-semibold text-accent-text">★ {average?.toFixed(1)}</span> average from {count}{" "}
        {count === 1 ? "review" : "reviews"}
      </p>
      <ul className="flex flex-col gap-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-lg border border-line bg-surface/60 p-4">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar name={shownName(review.user)} color={review.user.avatarColor} size="sm" />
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
                {review.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
