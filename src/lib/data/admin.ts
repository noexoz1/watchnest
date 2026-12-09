import "server-only";

import { connection } from "next/server";
import { db } from "@/lib/db";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// The page shows the newest rows only; enough for a coursework-sized site and
// keeps the page fast if it grows.
const LIST_LIMIT = 100;

/** Everything the /admin page shows. Callers must check isAdmin() first. */
export async function getAdminOverview() {
  // Counts change with every sign-up and review and "this week" depends on the
  // current time, so read fresh data on every request.
  await connection();
  const weekAgo = new Date(Date.now() - WEEK_MS);

  const [users, newUsers, reviews, rating, planned, watched, mostAdded, userRows, reviewRows] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: weekAgo } } }),
    db.review.count(),
    db.review.aggregate({ _avg: { rating: true } }),
    db.watchlistItem.count({ where: { status: "PLANNED" } }),
    db.watchlistItem.count({ where: { status: "WATCHED" } }),
    // Titles on the most users' lists (planned or watched).
    db.watchlistItem.groupBy({
      by: ["tmdbId", "mediaType", "title"],
      _count: { _all: true },
      orderBy: { _count: { tmdbId: "desc" } },
      take: 5,
    }),
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        createdAt: true,
        _count: { select: { watchlist: true, reviews: true } },
      },
    }),
    db.review.findMany({
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      select: {
        id: true,
        tmdbId: true,
        mediaType: true,
        title: true,
        rating: true,
        text: true,
        createdAt: true,
        user: { select: { username: true, displayName: true } },
      },
    }),
  ]);

  return {
    stats: { users, newUsers, reviews, averageRating: rating._avg.rating, planned, watched },
    mostAdded: mostAdded.map((row) => ({ ...row, count: row._count._all })),
    users: userRows,
    reviews: reviewRows,
  };
}
