"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { finishSetup, getCurrentUser } from "@/lib/auth/session";
import { toDbMediaType, WatchStatus } from "@/lib/data/library";
import { localePath } from "@/lib/i18n/config";
import { requestLocale, requestText } from "@/lib/i18n/request";
import { hasProfanity } from "@/lib/moderation/profanity";
import { findDetails } from "@/lib/tmdb/tmdb";
import {
  likeSchema,
  ratingSchema,
  reviewSchema,
  titleRefSchema,
  watchStatusSchema,
  type ReviewResult,
} from "@/lib/validation/library";

// Each action re-checks the session itself: Server Actions are public HTTP
// endpoints, so hiding a button in the UI is not enough.
async function signedInUser() {
  const user = await getCurrentUser();
  if (!user) redirect(localePath("/login", await requestLocale()));
  await finishSetup(user);
  return user;
}

export async function updateWatchStatus(formData: FormData) {
  const user = await signedInUser();
  const parsed = watchStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { mediaType, tmdbId, status } = parsed.data;
  const key = { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) };

  if (status === "REMOVE") {
    await db.watchlistItem.deleteMany({ where: key });
  } else {
    // Title and poster come from TMDB on the server, not from the form,
    // so users can't store made-up titles or ids that don't exist. Always the
    // English title, whatever language the page is in (see localizeSaved).
    const details = await findDetails(mediaType, tmdbId, "en");
    if (!details) return;
    const fields = { title: details.title, posterPath: details.posterPath };
    await db.watchlistItem.upsert({
      where: { userId_tmdbId_mediaType: key },
      create: { ...key, ...fields, status: WatchStatus[status] },
      update: { ...fields, status: WatchStatus[status] },
    });
  }
  refresh();
}

export type QuickAddResult =
  | { ok: true; status: "PLANNED" | "WATCHED" | null }
  | { ok: false; reason: "signed-out" | "invalid" };

// The "+" button on poster cards: adds a title to "Want to watch", or removes
// it again. Called from JavaScript (not a form), so it returns a result
// instead of redirecting. A title already marked as watched is left alone;
// that is changed on the details page, where the review is too.
export async function quickAdd(input: { mediaType: string; tmdbId: number; add: boolean }): Promise<QuickAddResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  await finishSetup(user);
  const parsed = titleRefSchema.safeParse(input);
  if (!parsed.success || typeof input.add !== "boolean") return { ok: false, reason: "invalid" };
  const { mediaType, tmdbId } = parsed.data;
  const key = { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) };

  let status: "PLANNED" | "WATCHED" | null = null;
  if (input.add) {
    const details = await findDetails(mediaType, tmdbId, "en");
    if (!details) return { ok: false, reason: "invalid" };
    const fields = { title: details.title, posterPath: details.posterPath };
    const item = await db.watchlistItem.upsert({
      where: { userId_tmdbId_mediaType: key },
      create: { ...key, ...fields, status: WatchStatus.PLANNED },
      update: {}, // already on the list (maybe as watched): keep it as it is
    });
    status = item.status;
  } else {
    await db.watchlistItem.deleteMany({ where: { ...key, status: WatchStatus.PLANNED } });
  }
  // Pages already in the browser (e.g. a prefetched details page) refetch the new state.
  refresh();
  return { ok: true, status };
}

// The heart on a details page. The form says which state it wants (instead of
// "switch it"), so a double click or a repeated request can't end up reversed.
export async function setLiked(formData: FormData) {
  const user = await signedInUser();
  const parsed = likeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { mediaType, tmdbId, liked } = parsed.data;
  const key = { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) };

  if (liked === "no") {
    await db.likedTitle.deleteMany({ where: key });
  } else {
    const details = await findDetails(mediaType, tmdbId, "en");
    if (!details) return;
    await db.likedTitle.upsert({
      where: { userId_tmdbId_mediaType: key },
      create: { ...key, title: details.title, posterPath: details.posterPath },
      update: {},
    });
  }
  refresh();
}

type Key = { userId: string; tmdbId: number; mediaType: ReturnType<typeof toDbMediaType> };
type TitleFields = { title: string; posterPath: string | null };

// Rating or reviewing a title means you've seen it, so mark it as watched.
const markWatched = (key: Key, fields: TitleFields) =>
  db.watchlistItem.upsert({
    where: { userId_tmdbId_mediaType: key },
    create: { ...key, ...fields, status: WatchStatus.WATCHED },
    update: { status: WatchStatus.WATCHED },
  });

// The stars on a details page. Changes only the rating, never a written review.
export async function rateTitle(input: { mediaType: string; tmdbId: number; rating: number | null }): Promise<boolean> {
  const user = await signedInUser();
  const parsed = ratingSchema.safeParse(input);
  if (!parsed.success) return false;
  const { mediaType, tmdbId, rating } = parsed.data;
  const key = { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) };

  if (rating === null) {
    // A review with a text stays, without its rating; without one nothing is left to keep.
    await db.$transaction([
      db.review.deleteMany({ where: { ...key, text: null } }),
      db.review.updateMany({ where: key, data: { rating: null } }),
    ]);
  } else {
    const details = await findDetails(mediaType, tmdbId, "en");
    if (!details) return false;
    const fields = { title: details.title, posterPath: details.posterPath };
    await db.$transaction([
      db.review.upsert({
        where: { userId_tmdbId_mediaType: key },
        create: { ...key, ...fields, rating },
        update: { ...fields, rating },
      }),
      markWatched(key, fields),
    ]);
  }
  refresh();
  return true;
}

// The review window: text, stars and heart are saved together.
export async function saveReview(input: {
  mediaType: string;
  tmdbId: number;
  rating: number | null;
  text: string;
  liked: boolean;
}): Promise<ReviewResult> {
  const user = await signedInUser();
  const t = await requestText();
  const parsed = reviewSchema(t).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { mediaType, tmdbId, rating, text, liked } = parsed.data;

  const details = await findDetails(mediaType, tmdbId, "en");
  if (!details) return { ok: false, message: t.messages.titleNotFound };

  const key = { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) };
  const fields = { title: details.title, posterPath: details.posterPath };

  await db.$transaction([
    db.review.upsert({
      where: { userId_tmdbId_mediaType: key },
      create: { ...key, ...fields, rating, text },
      update: { ...fields, rating, text },
    }),
    markWatched(key, fields),
    liked
      ? db.likedTitle.upsert({ where: { userId_tmdbId_mediaType: key }, create: { ...key, ...fields }, update: {} })
      : db.likedTitle.deleteMany({ where: key }),
  ]);
  refresh();
  return { ok: true, message: text && hasProfanity(text) ? t.messages.reviewMasked : t.messages.reviewSaved };
}

export async function deleteReview(formData: FormData) {
  const user = await signedInUser();
  const parsed = titleRefSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { mediaType, tmdbId } = parsed.data;

  // deleteMany with the userId in the filter: a user can only ever delete their own review.
  await db.review.deleteMany({
    where: { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) },
  });
  refresh();
}
