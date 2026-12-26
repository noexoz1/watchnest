import { z } from "zod";
import type { Text } from "@/lib/i18n/text";
import { AVATAR_COLOR_KEYS } from "@/lib/profile";

// The nick has its own checks (src/lib/nick.ts), because they need the database.
export const profileSchema = ({ validation: t }: Text) => z.object({
  avatarColor: z.enum(AVATAR_COLOR_KEYS, { error: t.colour }),
});

export type ProfileFormState =
  | {
      ok?: boolean;
      message?: string;
      fieldErrors?: Partial<Record<"nick" | "avatarColor", string[]>>;
    }
  | undefined;

export type PhotoState = { ok: boolean; message: string };
