import { z } from "zod";
import { AVATAR_COLOR_KEYS, DISPLAY_NAME_MAX } from "@/lib/profile";

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(DISPLAY_NAME_MAX, `Display names can be at most ${DISPLAY_NAME_MAX} characters.`)
    // No invisible control characters (line breaks, zero-width tricks).
    .regex(/^[^\p{C}]*$/u, "Display names can't contain hidden or control characters.")
    .transform((name) => name || null),
  avatarColor: z.enum(AVATAR_COLOR_KEYS, { error: "Choose one of the colours." }),
});

export type ProfileFormState =
  | {
      ok?: boolean;
      message?: string;
      fieldErrors?: Partial<Record<"displayName" | "avatarColor", string[]>>;
    }
  | undefined;
