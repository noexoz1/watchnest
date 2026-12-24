"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { toDbMediaType, WatchStatus } from "@/lib/data/library";
import { localePath } from "@/lib/i18n/config";
import { requestLocale, requestText } from "@/lib/i18n/request";
import { findDetails } from "@/lib/tmdb/tmdb";
import {
  reviewSchema,
  titleRefSchema,
  watchStatusSchema,
  type ReviewFormState,
} from "@/lib/validation/library";

// Each action re-checks the session itself: Server Actions are public HTTP
// endpoints, so hiding a button in the UI is not enough.
async function signedInUser() {
  const user = await getCurrentUser();
  if (!user) redirect(localePath("/login", await requestLocale()));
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

export async function saveReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const user = await signedInUser();
  const t = await requestText();
  const parsed = reviewSchema(t).safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { mediaType, tmdbId, rating, text } = parsed.data;

  const details = await findDetails(mediaType, tmdbId, "en");
  if (!details) return { message: t.messages.titleNotFound };

  const key = { userId: user.id, tmdbId, mediaType: toDbMediaType(mediaType) };
  const fields = { title: details.title, posterPath: details.posterPath };

  await db.$transaction([
    db.review.upsert({
      where: { userId_tmdbId_mediaType: key },
      create: { ...key, ...fields, rating, text },
      update: { ...fields, rating, text },
    }),
    // Rating a title means you've seen it, so mark it as watched.
    db.watchlistItem.upsert({
      where: { userId_tmdbId_mediaType: key },
      create: { ...key, ...fields, status: WatchStatus.WATCHED },
      update: { status: WatchStatus.WATCHED },
    }),
  ]);
  refresh();
  return { ok: true, message: t.messages.reviewSaved };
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
