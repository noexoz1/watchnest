import { z } from "zod";
import type { Text } from "@/lib/i18n/text";
import { NICK_MAX } from "@/lib/profile";

// Schemas are functions of the text, so error messages are in the visitor's language.

// Plain letters only: "аdmin" with a Cyrillic "а" would look just like "admin".
export const nickSchema = ({ validation: t }: Text) =>
  z
    .string()
    .trim()
    .min(3, t.usernameShort)
    .max(NICK_MAX, t.usernameLong)
    .regex(/^[a-zA-Z0-9_]+$/, t.usernameChars);

// 254 characters is the longest valid email address (RFC 5321).
const email = (t: Text["validation"]) => z.email(t.email).max(254, t.emailLong).trim().toLowerCase();

export const emailSchema = ({ validation: t }: Text) => z.object({ email: email(t) });

export const PASSWORD_MIN = 8;

export const registerSchema = ({ validation: t }: Text) => z.object({
  email: email(t),
  password: z
    .string()
    .min(PASSWORD_MIN, t.passwordShort)
    .max(128, t.passwordLong),
  passwordConfirm: z.string(),
}).refine((form) => form.password === form.passwordConfirm, {
  path: ["passwordConfirm"],
  error: t.passwordsDiffer,
  // Checked even when another field is wrong, so all mistakes show at once.
  when: () => true,
});

export const loginSchema = ({ validation: t }: Text) => z.object({
  email: email(t),
  // Same cap as at sign-up: hashing a huge string would tie up the server.
  password: z.string().min(1, t.passwordMissing).max(128, t.passwordLong),
});

export type AuthFormState =
  | {
      message?: string;
      fieldErrors?: Partial<Record<"email" | "password" | "passwordConfirm", string[]>>;
      values?: { email?: string };
    }
  | undefined;

export type NickFormState = { message: string; nick: string } | undefined;

/** On /verify: the answer to a code, to "send again" and to a changed address. */
export type VerifyFormState = { ok: boolean; message: string } | undefined;
