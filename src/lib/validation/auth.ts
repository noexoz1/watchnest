import { z } from "zod";

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(20, "Username must be at most 20 characters.")
    .regex(/^[a-zA-Z0-9_]+$/, "Use only letters, numbers and underscores."),
  // 254 characters is the longest valid email address (RFC 5321).
  email: z.email("Enter a valid email address.").max(254, "Email must be at most 254 characters.").trim().toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

export const loginSchema = z.object({
  // 254 characters is the longest valid email address (RFC 5321).
  email: z.email("Enter a valid email address.").max(254, "Email must be at most 254 characters.").trim().toLowerCase(),
  // Same cap as at sign-up: hashing a huge string would tie up the server.
  password: z.string().min(1, "Enter your password.").max(128, "Password must be at most 128 characters."),
});

export type AuthFormState =
  | {
      message?: string;
      fieldErrors?: Partial<Record<"username" | "email" | "password", string[]>>;
      values?: { username?: string; email?: string };
    }
  | undefined;
