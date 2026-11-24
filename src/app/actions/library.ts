"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { toDbMediaType, WatchStatus } from "@/lib/data/library";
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
  if (!user) redirect("/login");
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
    // so users can't store made-up titles or ids that don't exist.
    const details = await findDetails(mediaType, tmdbId);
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

export async function saveReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const user = await signedInUser();
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { mediaType, tmdbId, rating, text } = parsed.data;

  const details = await findDetails(mediaType, tmdbId);
  if (!details) return { message: "This title could not be found." };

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
  return { ok: true, message: "Your review was saved." };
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
