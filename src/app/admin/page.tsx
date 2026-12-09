import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteReviewButton } from "@/components/admin/DeleteReviewButton";
import { PageTransition } from "@/components/motion/PageTransition";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminOverview } from "@/lib/data/admin";
import { fromDbMediaType } from "@/lib/data/library";
import { shownName } from "@/lib/profile";
import { mediaPath } from "@/lib/tmdb/urls";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

function FormattedDate({ date }: { date: Date }) {
  return <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>;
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
  const { stats, mostAdded, users, reviews } = await getAdminOverview();

  const statCards = [
    { label: "Users", value: stats.users },
    { label: "New this week", value: stats.newUsers },
    { label: "Reviews", value: stats.reviews },
    { label: "Average rating", value: stats.averageRating?.toFixed(1) ?? "–" },
    { label: "On watchlists", value: stats.planned },
    { label: "Marked watched", value: stats.watched },
  ];

  return (
    <div className="flex flex-col gap-12">
      <header>
        <h1 className="font-display text-5xl leading-none tracking-wide">Admin</h1>
        <p className="mt-2 text-sm text-muted">
          Site statistics, users and review moderation. Only admins see this page.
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

      <Section title="Most added titles">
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
                  {row.count} {row.count === 1 ? "list" : "lists"}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty text="No titles on anyone's list yet." />
        )}
      </Section>

      <Section title="Users" count={stats.users}>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">Users, newest first</caption>
            <thead className="bg-surface/60 text-xs text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  User
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Joined
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  List items
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Reviews
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((user) => (
                <tr key={user.id}>
                  <th scope="row" className="px-4 py-3 font-normal">
                    <span className="font-medium">{shownName(user)}</span>{" "}
                    <span className="text-muted">@{user.username}</span>
                    {user.role === "ADMIN" && (
                      <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs font-medium text-on-accent">
                        Admin
                      </span>
                    )}
                  </th>
                  <td className="px-4 py-3 text-muted">
                    <FormattedDate date={user.createdAt} />
                  </td>
                  <td className="px-4 py-3 text-right">{user._count.watchlist}</td>
                  <td className="px-4 py-3 text-right">{user._count.reviews}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Reviews" count={stats.reviews}>
        {reviews.length ? (
          <ul className="flex flex-col gap-3">
            {reviews.map((review) => {
              const author = shownName(review.user);
              return (
                <li key={review.id} className="rounded-lg border border-line bg-surface/60 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <Link
                      href={mediaPath(fromDbMediaType(review.mediaType), review.tmdbId, review.title)}
                      className="font-medium hover:underline"
                    >
                      {review.title || "Untitled"}
                    </Link>
                    <span className="text-sm">
                      <span className="font-semibold text-accent-text">{review.rating}</span>
                      <span className="text-muted">/10</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {author} (@{review.user.username}) · <FormattedDate date={review.createdAt} />
                  </p>
                  {review.text && <p className="mt-3 whitespace-pre-line text-sm">{review.text}</p>}
                  <div className="mt-3">
                    <DeleteReviewButton reviewId={review.id} label={`${review.title} by ${author}`} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty text="No reviews yet." />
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
