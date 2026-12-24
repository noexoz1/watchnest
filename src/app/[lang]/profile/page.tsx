import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { isAdmin, requireUser } from "@/lib/auth/session";
import { getProfileData, savedToSummary } from "@/lib/data/library";
import { formatRating, formatScore } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { localizeSaved } from "@/lib/tmdb/tmdb";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";
import { PageTransition } from "@/components/motion/PageTransition";
import { Avatar } from "@/components/profile/Avatar";
import { shownName } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).profile.title, robots: { index: false } };
}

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
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const data = await getProfileData(user.id);
  const { reviews, stats } = data;
  const [planned, watched, liked, reviewed] = await Promise.all(
    [data.planned, data.watched, data.liked, reviews].map((items) => localizeSaved(items.map(savedToSummary), locale)),
  );

  const statCards = [
    { label: t.watch.want, value: stats.planned },
    { label: t.profile.moviesWatched, value: stats.watchedMovies },
    { label: t.profile.seriesWatched, value: stats.watchedSeries },
    { label: t.profile.averageRating, value: stats.averageRating === null ? "–" : formatRating(stats.averageRating, locale) },
  ];

  return (
    <div className="flex flex-col gap-12">
      <header>
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={shownName(user)} color={user.avatarColor} photo={user.photo} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-5xl leading-none tracking-wide">{t.profile.hi(shownName(user))}</h1>
            <p className="mt-1 text-sm text-muted">@{user.username}</p>
          </div>
          {/* On phones the buttons get their own row, so long names have room. */}
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            {/* Only admins see this link; the page and its actions check the role again on the server. */}
            {isAdmin(user) && (
              <Link
                href="/admin"
                className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95"
              >
                {t.nav.admin}
              </Link>
            )}
            <Link
              href="/lists"
              className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95"
            >
              {t.myLists}
            </Link>
            <Link
              href="/profile/settings"
              className="rounded-md border border-line-strong px-4 py-2 text-sm hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95"
            >
              {t.profile.edit}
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

      <ProfileSection title={t.watch.want} count={planned.length}>
        {planned.length ? (
          <MediaGrid items={planned} />
        ) : (
          <EmptyState text={t.profile.noPlanned} />
        )}
      </ProfileSection>

      <ProfileSection title={t.watched} count={watched.length}>
        {watched.length ? (
          <MediaGrid items={watched} />
        ) : (
          <EmptyState text={t.profile.noWatched} />
        )}
      </ProfileSection>

      <ProfileSection title={t.profile.liked} count={liked.length}>
        {liked.length ? (
          <MediaGrid items={liked} />
        ) : (
          <EmptyState text={t.profile.noLiked} />
        )}
      </ProfileSection>

      <ProfileSection title={t.profile.reviews} count={reviews.length}>
        {reviews.length ? (
          <ul className="flex flex-col gap-3">
            {reviews.map((review, i) => {
              const title = reviewed[i];
              const href = mediaPath(title.mediaType, title.id, title.slug);
              const poster = tmdbImage(title.posterPath, "w185");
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
                      {title.title || t.untitled}
                    </Link>
                    {review.rating !== null && (
                      <p className="text-sm font-semibold text-accent-text">★ {formatScore(review.rating, locale)}/10</p>
                    )}
                    {review.text && (
                      <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-subtle">{review.text}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState text={t.profile.noReviews} />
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

async function EmptyState({ text }: { text: string }) {
  const t = await getText();
  return (
    <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">
      {text}{" "}
      <Link href="/search" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
        {t.profile.find}
      </Link>
    </p>
  );
}
