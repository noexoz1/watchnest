import "server-only";

import { randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Text } from "@/lib/i18n/text";
import { isOffensiveNick } from "@/lib/moderation/profanity";
import { nickSchema } from "@/lib/validation/auth";

// Names that would look official next to a review.
const RESERVED = new Set([
  "admin", "administrator", "moderator", "mod", "yonetici", "support", "destek", "official", "resmi",
  "system", "root", "staff", "watchnest", "null", "undefined",
]);

/** A stand-in until the new user has picked a nick on /welcome. */
export const placeholderNick = () => `user_${randomBytes(6).toString("hex")}`;

export type NickCheck = { ok: true; nick: string } | { ok: false; message: string };

/** All the rules for a nick, including whether someone else has it. */
export async function checkNickFor(userId: string, value: unknown, t: Text): Promise<NickCheck> {
  const parsed = nickSchema(t).safeParse(value);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const nick = parsed.data;

  // "Admin_1" is as misleading as "admin".
  if (RESERVED.has(nick.toLowerCase().replace(/[_\d]/g, ""))) return { ok: false, message: t.messages.nickReserved };
  if (isOffensiveNick(nick)) return { ok: false, message: t.messages.nickOffensive };

  // Raw SQL because Prisma can't compare without looking at capitals on SQLite.
  // The value is sent as a parameter, so it can't change the query.
  const taken = await db.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "User" WHERE "username" = ${nick} COLLATE NOCASE AND "id" <> ${userId} LIMIT 1`;
  return taken.length ? { ok: false, message: t.messages.usernameTaken } : { ok: true, nick };
}

/** True when the database refused a value because another row has it already. */
export function isTakenError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
