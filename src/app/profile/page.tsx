import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { requireUser } from "@/lib/auth/session";
import { fromDbMediaType, getProfileData, savedToSummary } from "@/lib/data/library";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";
import { PageTransition } from "@/components/motion/PageTransition";
import { Avatar } from "@/components/profile/Avatar";
import { shownName } from "@/lib/profile";

export const metadata: Metadata = {
  title: "My profile",
  robots: { index: false },
};

export default function ProfilePage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <Suspense
          fallback={
            <>
              <div className="mb-8 h-9 w-48 animate-pulse rounded bg-surface-2" />
              <MediaGridSkeleton count={6} />
            </>
          }
        >
          <ProfileContent />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function ProfileContent() {
  // Redirects to /login when there is no valid session.
  const user = await requireUser();
  const { planned, watched, reviews, stats } = await getProfileData(user.id);

  const statCards = [
    { label: "Want to watch", value: stats.planned },
    { label: "Movies watched", value: stats.watchedMovies },
    { label: "Series watched", value: stats.watchedSeries },
    { label: "Average rating", value: stats.averageRating?.toFixed(1) ?? "–" },
  ];

  return (
    <div className="flex flex-col gap-12">
      <header>
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={shownName(user)} color={user.avatarColor} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-5xl leading-none tracking-wide">Hi, {shownName(user)}</h1>
            <p className="mt-1 text-sm text-muted">@{user.username}</p>
          </div>
          {/* On phones the buttons get their own row, so long names have room. */}
          <div className="flex w-full gap-3 sm:w-auto">
            <Link
              href="/lists"
              className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95"
            >
              My lists
            </Link>
            <Link
              href="/profile/settings"
              className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95"
            >
              Edit profile
            </Link>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-lg border border-line bg-surface/60 p-4">
              <dt className="text-xs text-muted">{card.label}</dt>
              <dd className="mt-1 text-2xl font-semibold">{card.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <ProfileSection title="Want to watch" count={planned.length}>
        {planned.length ? (
          <MediaGrid items={planned.map(savedToSummary)} />
        ) : (
          <EmptyState text="Nothing on your watchlist yet." />
        )}
      </ProfileSection>

      <ProfileSection title="Watched" count={watched.length}>
        {watched.length ? (
          <MediaGrid items={watched.map(savedToSummary)} />
        ) : (
          <EmptyState text="You haven't marked anything as watched yet." />
        )}
      </ProfileSection>

      <ProfileSection title="My reviews" count={reviews.length}>
        {reviews.length ? (
          <ul className="flex flex-col gap-3">
            {reviews.map((review) => {
              const href = mediaPath(fromDbMediaType(review.mediaType), review.tmdbId, review.title);
              const poster = tmdbImage(review.posterPath, "w185");
              return (
                <li key={review.id} className="flex gap-4 rounded-lg border border-line bg-surface/60 p-3">
                  {/* Same destination as the title link next to it, so it is hidden from
                      keyboard and screen readers to avoid a duplicate, unnamed link. */}
                  <Link
                    href={href}
                    tabIndex={-1}
                    aria-hidden
                    // self-start: don't stretch to the height of a long review.
                    className="relative aspect-[2/3] w-14 shrink-0 self-start overflow-hidden rounded bg-surface-2"
                  >
                    {poster && <Image src={poster} alt="" fill sizes="56px" className="object-cover" />}
                  </Link>
                  <div className="min-w-0">
                    <Link href={href} className="font-medium hover:text-accent-text">
                      {review.title || "Untitled"}
                    </Link>
                    <p className="text-sm font-semibold text-accent-text">★ {review.rating}/10</p>
                    {review.text && (
                      <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-subtle">{review.text}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState text="You haven't rated anything yet." />
        )}
      </ProfileSection>
    </div>
  );
}

function ProfileSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  const id = title.toLowerCase().replace(/\s+/g, "-");
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 text-xl font-semibold">
        {title} <span className="text-base font-normal text-muted">({count})</span>
      </h2>
      {children}
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">
      {text}{" "}
      <Link href="/search" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
        Find something to watch
      </Link>
    </p>
  );
}
