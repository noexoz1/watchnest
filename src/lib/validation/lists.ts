import { z } from "zod";
import type { Text } from "@/lib/i18n/text";
import { titleRefSchema } from "./library";

export const LIST_NAME_MAX = 60;
export const LIST_DESCRIPTION_MAX = 300;
// Generous for a person, but they stop a script from filling the database.
export const MAX_LISTS = 50;
export const MAX_LIST_ITEMS = 200;

const listId = z.string().min(1).max(40);

export const listSchema = ({ validation: t }: Text) => z.object({
  name: z
    .string()
    .trim()
    .min(1, t.listName)
    .max(LIST_NAME_MAX, t.listNameLong(LIST_NAME_MAX))
    // No invisible control characters (line breaks, zero-width tricks).
    .regex(/^[^\p{Cc}\p{Zl}\p{Zp}\u200B\u202A-\u202E\u2066-\u2069]*$/u, t.listNameHidden),
  description: z
    .string()
    .trim()
    .max(LIST_DESCRIPTION_MAX, t.descriptionLong(LIST_DESCRIPTION_MAX))
    .optional()
    .transform((text) => text || null),
});

export const listRefSchema = z.object({ listId });
export const listEditSchema = (text: Text) => listSchema(text).extend({ listId });
export const listItemSchema = titleRefSchema.extend({ listId });
export const sharingSchema = z.object({ listId, share: z.enum(["on", "off"]) });

export type ListFormState =
  | {
      ok?: boolean;
      message?: string;
      fieldErrors?: Partial<Record<"name" | "description", string[]>>;
    }
  | undefined;
