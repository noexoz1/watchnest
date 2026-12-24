import "server-only";

import { connection } from "next/server";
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
    voteAverage: 0,
  };
}

/** The signed-in user's list status and review for one title. */
export async function getUserEntry(userId: string, mediaType: MediaType, tmdbId: number) {
  const key = { userId, tmdbId, mediaType: toDbMediaType(mediaType) };
  const [item, review] = await Promise.all([
    db.watchlistItem.findUnique({ where: { userId_tmdbId_mediaType: key }, select: { status: true } }),
    db.review.findUnique({
      where: { userId_tmdbId_mediaType: key },
      select: { rating: true, text: true },
    }),
  ]);
  return { status: item?.status ?? null, review };
}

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
        user: { select: { username: true, displayName: true, avatarColor: true, photo: { select: { id: true } } } },
      },
    }),
    db.review.aggregate({ where, _avg: { rating: true }, _count: true }),
  ]);
  return {
    reviews,
    count: stats._count,
    average: stats._avg.rating ? Math.round(stats._avg.rating * 10) / 10 : null,
  };
}

/** Everything the profile page shows for the signed-in user. */
export async function getProfileData(userId: string) {
  const [items, reviews] = await Promise.all([
    db.watchlistItem.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
    db.review.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } }),
  ]);

  const planned = items.filter((i) => i.status === WatchStatus.PLANNED);
  const watched = items.filter((i) => i.status === WatchStatus.WATCHED);
  const averageRating = reviews.length
    ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
    : null;

  return {
    planned,
    watched,
    reviews,
    stats: {
      planned: planned.length,
      watchedMovies: watched.filter((i) => i.mediaType === DbMediaType.MOVIE).length,
      watchedSeries: watched.filter((i) => i.mediaType === DbMediaType.TV).length,
      reviews: reviews.length,
      averageRating,
    },
  };
}
