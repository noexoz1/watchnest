import { z } from "zod";

const titleRef = {
  mediaType: z.enum(["movie", "tv"]),
  tmdbId: z.coerce.number().int().positive(),
};

export const watchStatusSchema = z.object({
  ...titleRef,
  status: z.enum(["PLANNED", "WATCHED", "REMOVE"]),
});

export const reviewSchema = z.object({
  ...titleRef,
  rating: z.coerce
    .number({ error: "Choose a rating from 1 to 10." })
    .int()
    .min(1, "Choose a rating from 1 to 10.")
    .max(10, "Choose a rating from 1 to 10."),
  text: z
    .string()
    .trim()
    .max(1000, "Reviews can be at most 1000 characters.")
    .optional()
    .transform((t) => t || null),
});

export const titleRefSchema = z.object(titleRef);

export type ReviewFormState =
  | {
      ok?: boolean;
      message?: string;
      fieldErrors?: Partial<Record<"rating" | "text", string[]>>;
    }
  | undefined;
