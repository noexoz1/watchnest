import { z } from "zod";
import type { Text } from "@/lib/i18n/text";
import { AVATAR_COLOR_KEYS, DISPLAY_NAME_MAX } from "@/lib/profile";

export const profileSchema = ({ validation: t }: Text) => z.object({
  displayName: z
    .string()
    .trim()
    .max(DISPLAY_NAME_MAX, t.displayNameLong(DISPLAY_NAME_MAX))
    // No invisible control characters (line breaks, zero-width tricks).
    .regex(/^[^\p{C}]*$/u, t.displayNameHidden)
    .transform((name) => name || null),
  avatarColor: z.enum(AVATAR_COLOR_KEYS, { error: t.colour }),
});

export type ProfileFormState =
  | {
      ok?: boolean;
      message?: string;
      fieldErrors?: Partial<Record<"displayName" | "avatarColor", string[]>>;
    }
  | undefined;

export type PhotoState = { ok: boolean; message: string };
