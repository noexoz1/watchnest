import { z } from "zod";
import { titleRefSchema } from "./library";

export const LIST_NAME_MAX = 60;
export const LIST_DESCRIPTION_MAX = 300;
// Generous for a person, but they stop a script from filling the database.
export const MAX_LISTS = 50;
export const MAX_LIST_ITEMS = 200;

const listId = z.string().min(1).max(40);

export const listSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give your list a name.")
    .max(LIST_NAME_MAX, `List names can be at most ${LIST_NAME_MAX} characters.`)
    // No invisible control characters (line breaks, zero-width tricks).
    .regex(/^[^\p{Cc}\p{Zl}\p{Zp}\u200B\u202A-\u202E\u2066-\u2069]*$/u, "List names can't contain hidden characters."),
  description: z
    .string()
    .trim()
    .max(LIST_DESCRIPTION_MAX, `Descriptions can be at most ${LIST_DESCRIPTION_MAX} characters.`)
    .optional()
    .transform((text) => text || null),
});

export const listRefSchema = z.object({ listId });
export const listEditSchema = listSchema.extend({ listId });
export const listItemSchema = titleRefSchema.extend({ listId });
export const sharingSchema = z.object({ listId, share: z.enum(["on", "off"]) });

export type ListFormState =
  | {
      ok?: boolean;
      message?: string;
      fieldErrors?: Partial<Record<"name" | "description", string[]>>;
    }
  | undefined;
