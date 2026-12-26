import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { maskProfanity } from "@/lib/moderation/profanity";
import { db } from "@/lib/db";
import { MediaType as DbMediaType, WatchStatus } from "@/generated/prisma/client";
import type { MediaSummary, MediaType } from "@/lib/tmdb/types";
import { slugify } from "@/lib/tmdb/urls";

// Data access for a user's watchlist and reviews. Every function that returns
// private data takes the userId of the *signed-in* user from the session,
// never an id sent by the browser.

export { WatchStatus };

export function toDbMediaType(mediaType: MediaType): DbMediaType {
  return mediaType === "movie" ? DbMediaType.MOVIE : DbMediaType.TV;
}

export function fromDbMediaType(mediaType: DbMediaType): MediaType {
  return mediaType === DbMediaType.MOVIE ? "movie" : "tv";
}

/** A saved title in the shape poster cards expect. Titles are saved in English; see localizeSaved(). */
export function savedToSummary(item: {
  tmdbId: number;
  mediaType: DbMediaType;
  title: string;
  posterPath: string | null;
}): MediaSummary {
  return {
    id: item.tmdbId,
    mediaType: fromDbMediaType(item.mediaType),
    title: item.title,
    titleLang: "en",
    slug: slugify(item.title),
    posterPath: item.posterPath,
    backdropPath: null,
    year: null,
    overview: "",
  };
}

/**
 * The signed-in user's list status, review and like for one title.
 * cache(): two parts of the page need it but share one lookup.
 */
export const getUserEntry = cache(async (userId: string, mediaType: MediaType, tmdbId: number) => {
  const key = { userId, tmdbId, mediaType: toDbMediaType(mediaType) };
  const [item, review, like] = await Promise.all([
    db.watchlistItem.findUnique({ where: { userId_tmdbId_mediaType: key }, select: { status: true } }),
    db.review.findUnique({
      where: { userId_tmdbId_mediaType: key },
      select: { rating: true, text: true },
    }),
    db.likedTitle.findUnique({ where: { userId_tmdbId_mediaType: key }, select: { id: true } }),
  ]);
  return { status: item?.status ?? null, review, liked: like !== null };
});

/**
 * Which titles are on the signed-in user's list, keyed like "movie-550".
 * Sent to the browser so every poster card can show its quick-add state.
 */
export async function getLibraryStatuses(userId: string): Promise<Record<string, "PLANNED" | "WATCHED">> {
  const items = await db.watchlistItem.findMany({
    where: { userId },
    select: { tmdbId: true, mediaType: true, status: true },
  });
  return Object.fromEntries(items.map((i) => [`${fromDbMediaType(i.mediaType)}-${i.tmdbId}`, i.status]));
}

/** The signed-in user's own ratings and likes, keyed the same way, for the poster cards. */
export async function getLibraryMarks(userId: string) {
  const select = { tmdbId: true, mediaType: true } as const;
  const [ratings, likes] = await Promise.all([
    db.review.findMany({ where: { userId, rating: { not: null } }, select: { ...select, rating: true } }),
    db.likedTitle.findMany({ where: { userId }, select }),
  ]);
  const marks: Record<string, { rating?: number; liked?: true }> = {};
  const mark = (item: { tmdbId: number; mediaType: DbMediaType }) =>
    (marks[`${fromDbMediaType(item.mediaType)}-${item.tmdbId}`] ??= {});
  for (const item of ratings) if (item.rating !== null) mark(item).rating = item.rating;
  for (const item of likes) mark(item).liked = true;
  return marks;
}

/** How many users watched and liked one title, and how many lists it is in. */
export async function getTitleStats(mediaType: MediaType, tmdbId: number) {
  await connection(); // read per request, like the reviews below
  const where = { tmdbId, mediaType: toDbMediaType(mediaType) };
  const [watched, planned, listed, likes] = await Promise.all([
    db.watchlistItem.count({ where: { ...where, status: WatchStatus.WATCHED } }),
    db.watchlistItem.count({ where: { ...where, status: WatchStatus.PLANNED } }),
    db.listItem.count({ where }),
    db.likedTitle.count({ where }),
  ]);
  // "Want to watch" is everyone's first list, so it counts next to their own named lists.
  return { watched, lists: planned + listed, likes };
}

/** Public reviews for one title, newest first, plus the WatchNest average. */
export async function getTitleReviews(mediaType: MediaType, tmdbId: number) {
  // Read at request time (not prerendered or cached), so new reviews show up
  // immediately.
  await connection();
  const where = { tmdbId, mediaType: toDbMediaType(mediaType) };
  const [reviews, stats] = await Promise.all([
    db.review.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: {
        id: true,
        rating: true,
        text: true,
        updatedAt: true,
        user: {
          select: {
            username: true,
            avatarColor: true,
            photo: { select: { id: true } },
            likes: { where, select: { id: true } }, // did they like this title?
          },
        },
      },
    }),
    db.review.aggregate({ where, _avg: { rating: true }, _count: { _all: true, rating: true } }),
  ]);
  return {
    // Masked here, on the server, so the original words never reach the browser.
    reviews: reviews.map((review) => ({ ...review, text: review.text && maskProfanity(review.text) })),
    count: stats._count._all,
    rated: stats._count.rating,
    average: stats._avg.rating ? Math.round(stats._avg.rating * 10) / 10 : null,
  };
}

/** Everything the profile page shows for the signed-in user. */
export async function getProfileData(userId: string) {
  const [items, reviews, liked] = await Promise.all([
    db.watchlistItem.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
    db.review.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
    db.likedTitle.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
  ]);

  const planned = items.filter((i) => i.status === WatchStatus.PLANNED);
  const watched = items.filter((i) => i.status === WatchStatus.WATCHED);
  const ratings = reviews.flatMap((r) => r.rating ?? []);
  const averageRating = ratings.length
    ? Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) / 10
    : null;

  return {
    planned,
    watched,
    reviews,
    liked,
    stats: {
      planned: planned.length,
      watchedMovies: watched.filter((i) => i.mediaType === DbMediaType.MOVIE).length,
      watchedSeries: watched.filter((i) => i.mediaType === DbMediaType.TV).length,
      reviews: reviews.length,
      averageRating,
    },
  };
}
