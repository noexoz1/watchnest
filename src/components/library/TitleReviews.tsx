import { getTitleReviews } from "@/lib/data/library";
import type { MediaType } from "@/lib/tmdb/types";

// Reviews written by WatchNest users. Rendered inside <Suspense>.
export async function TitleReviews({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const { reviews, count, average } = await getTitleReviews(mediaType, tmdbId);

  if (count === 0) {
    return <p className="text-sm text-zinc-400">No reviews from WatchNest users yet. Be the first!</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-300">
        <span className="font-semibold text-amber-400">★ {average?.toFixed(1)}</span> average from {count}{" "}
        {count === 1 ? "review" : "reviews"}
      </p>
      <ul className="flex flex-col gap-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">{review.user.username}</span>
              <span className="font-semibold text-amber-400">★ {review.rating}/10</span>
            </div>
            {/* React escapes this text, so HTML or scripts in a review are shown as plain text (XSS protection). */}
            {review.text && <p className="mt-2 whitespace-pre-line text-sm text-zinc-300">{review.text}</p>}
            <p className="mt-2 text-xs text-zinc-500">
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
