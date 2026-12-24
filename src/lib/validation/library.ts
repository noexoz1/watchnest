import { z } from "zod";
import type { Text } from "@/lib/i18n/text";

const titleRef = {
  mediaType: z.enum(["movie", "tv"]),
  tmdbId: z.coerce.number().int().positive(),
};

export const watchStatusSchema = z.object({
  ...titleRef,
  status: z.enum(["PLANNED", "WATCHED", "REMOVE"]),
});

export const likeSchema = z.object({
  ...titleRef,
  liked: z.enum(["yes", "no"]),
});

export const REVIEW_MAX = 1000;

// Half steps from 0.5 to 10; null = no rating.
const rating = z.number().min(0.5).max(10).multipleOf(0.5).nullable();

export const ratingSchema = z.object({ ...titleRef, rating });

// A review needs a text or a rating; the heart alone isn't a review.
export const reviewSchema = ({ validation: t }: Text) =>
  z
    .object({
      ...titleRef,
      rating,
      text: z
        .string()
        .trim()
        .max(REVIEW_MAX, t.reviewLong(REVIEW_MAX))
        .transform((text) => text || null),
      liked: z.boolean(),
    })
    .refine((review) => review.text !== null || review.rating !== null, t.reviewEmpty);

export const titleRefSchema = z.object(titleRef);

export type ReviewResult = { ok: boolean; message: string };
