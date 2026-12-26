import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { DeleteReviewButton } from "@/components/admin/DeleteReviewButton";
import { PageTransition } from "@/components/motion/PageTransition";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminOverview } from "@/lib/data/admin";
import { fromDbMediaType } from "@/lib/data/library";
import { formatDate, formatRating, formatScore, type Locale } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { hasProfanity } from "@/lib/moderation/profanity";
import { mediaPath } from "@/lib/tmdb/urls";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).nav.admin, robots: { index: false } };
}

function FormattedDate({ date, locale }: { date: Date; locale: Locale }) {
  return <time dateTime={date.toISOString()}>{formatDate(date, locale, "short")}</time>;
}

export default function AdminPage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        {/* The admin check reads the session cookie, so it runs inside Suspense. */}
        <Suspense fallback={<div className="h-9 w-48 animate-pulse rounded bg-surface-2" />}>
          <AdminContent />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function AdminContent() {
  // Everyone except admins gets the 404 page.
  await requireAdmin();
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const { stats, mostAdded, users, reviews } = await getAdminOverview();

  const statCards = [
    { label: t.admin.users, value: stats.users },
    { label: t.admin.newThisWeek, value: stats.newUsers },
    { label: t.admin.reviews, value: stats.reviews },
    { label: t.admin.averageRating, value: stats.averageRating === null ? "–" : formatRating(stats.averageRating, locale) },
    { label: t.admin.onWatchlists, value: stats.planned },
    { label: t.admin.markedWatched, value: stats.watched },
  ];

  return (
    <div className="flex flex-col gap-12">
      <header>
        <h1 className="font-display text-5xl leading-none tracking-wide">{t.nav.admin}</h1>
        <p className="mt-2 text-sm text-muted">
          {t.admin.text}
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-lg border border-line bg-surface/60 p-4">
              <dt className="text-xs text-muted">{card.label}</dt>
              <dd className="mt-1 text-2xl font-semibold">{card.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <Section title={t.admin.mostAdded}>
        {mostAdded.length ? (
          <ol className="flex flex-col gap-2">
            {mostAdded.map((row, index) => (
              <li
                key={`${row.mediaType}-${row.tmdbId}`}
                className="flex items-center gap-3 rounded-lg border border-line bg-surface/60 px-4 py-3"
              >
                <span className="w-5 text-sm text-muted">{index + 1}</span>
                <Link
                  href={mediaPath(fromDbMediaType(row.mediaType), row.tmdbId, row.title)}
                  className="min-w-0 flex-1 truncate font-medium hover:underline"
                >
                  {row.title}
                </Link>
                <span className="text-sm text-muted">
                  {t.admin.lists(row.count)}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty text={t.admin.noTitles} />
        )}
      </Section>

      <Section title={t.admin.users} count={stats.users}>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">{t.admin.usersCaption}</caption>
            <thead className="bg-surface/60 text-xs text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t.admin.user}
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t.admin.joined}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  {t.admin.listItems}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  {t.admin.reviews}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id}>
                  <th scope="row" className="px-4 py-3 font-normal">
                    <span className="font-medium">{user.username}</span>
                    {user.role === "ADMIN" && (
                      <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs font-medium text-on-accent">
                        {t.nav.admin}
                      </span>
                    )}
                  </th>
                  <td className="px-4 py-3 text-muted">
                    <FormattedDate date={user.createdAt} locale={locale} />
                  </td>
                  <td className="px-4 py-3 text-right">{user._count.watchlist}</td>
                  <td className="px-4 py-3 text-right">{user._count.reviews}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={t.admin.reviews} count={stats.reviews}>
        {reviews.length ? (
          <ul className="flex flex-col gap-3">
            {reviews.map((review) => {
              const author = review.user.username;
              return (
                <li key={review.id} className="rounded-lg border border-line bg-surface/60 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <Link
                      href={mediaPath(fromDbMediaType(review.mediaType), review.tmdbId, review.title)}
                      className="font-medium hover:underline"
                    >
                      {review.title || t.untitled}
                    </Link>
                    {review.rating !== null && (
                      <span className="text-sm">
                        <span className="font-semibold text-accent-text">{formatScore(review.rating, locale)}</span>
                        <span className="text-muted">/10</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {author} · <FormattedDate date={review.createdAt} locale={locale} />
                  </p>
                  {/* Admins read the original text; everyone else sees swear words as stars. */}
                  {review.text && <p className="mt-3 whitespace-pre-line text-sm">{review.text}</p>}
                  {review.text && hasProfanity(review.text) && (
                    <p className="mt-2 text-xs text-accent-text">{t.admin.masked}</p>
                  )}
                  <div className="mt-3">
                    <DeleteReviewButton reviewId={review.id} label={t.admin.reviewBy(review.title, author)} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty text={t.admin.noReviews} />
        )}
      </Section>
    </div>
  );
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">
        {title}
        {count !== undefined && <span className="ml-2 text-base font-normal text-muted">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">{text}</p>;
}
