import { z } from "zod";
import type { Text } from "@/lib/i18n/text";

// Schemas are functions of the text, so error messages are in the visitor's language.

export const registerSchema = ({ validation: t }: Text) => z.object({
  username: z
    .string()
    .trim()
    .min(3, t.usernameShort)
    .max(20, t.usernameLong)
    .regex(/^[a-zA-Z0-9_]+$/, t.usernameChars),
  // 254 characters is the longest valid email address (RFC 5321).
  email: z.email(t.email).max(254, t.emailLong).trim().toLowerCase(),
  password: z
    .string()
    .min(8, t.passwordShort)
    .max(128, t.passwordLong),
});

export const loginSchema = ({ validation: t }: Text) => z.object({
  // 254 characters is the longest valid email address (RFC 5321).
  email: z.email(t.email).max(254, t.emailLong).trim().toLowerCase(),
  // Same cap as at sign-up: hashing a huge string would tie up the server.
  password: z.string().min(1, t.passwordMissing).max(128, t.passwordLong),
});

export type AuthFormState =
  | {
      message?: string;
      fieldErrors?: Partial<Record<"username" | "email" | "password", string[]>>;
      values?: { username?: string; email?: string };
    }
  | undefined;
