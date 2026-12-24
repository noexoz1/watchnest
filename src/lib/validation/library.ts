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

export const reviewSchema = ({ validation: t }: Text) => z.object({
  ...titleRef,
  rating: z.coerce
    .number({ error: t.rating })
    .int()
    .min(1, t.rating)
    .max(10, t.rating),
  text: z
    .string()
    .trim()
    .max(1000, t.reviewLong)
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
