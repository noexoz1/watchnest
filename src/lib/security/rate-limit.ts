import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

// Simple sliding-window rate limiter stored in the database, so limits
// survive restarts and work the same if the app runs on several servers.

type Limit = { max: number; windowMs: number };

export const LIMITS = {
  // Failed logins for one email address (slows down password guessing).
  loginPerEmail: { max: 5, windowMs: 15 * 60 * 1000 },
  // Failed logins from one IP across all emails (slows down credential stuffing).
  loginPerIp: { max: 20, windowMs: 15 * 60 * 1000 },
  // New accounts from one IP (slows down spam sign-ups).
  registerPerIp: { max: 5, windowMs: 60 * 60 * 1000 },
  // Sign-ups from one IP that hit an email or username already in use. The
  // form has to say "already exists" to be usable, so this caps how many
  // addresses someone can test that way (account enumeration).
  registerTakenPerIp: { max: 10, windowMs: 60 * 60 * 1000 },
  // Nick changes by one account, so people stay recognisable next to their reviews.
  nickPerUser: { max: 3, windowMs: 24 * 60 * 60 * 1000 },
  // Emails with a code, so nobody can flood an inbox or use up what our Gmail
  // account may send in a day (about 500).
  codePerEmail: { max: 5, windowMs: 60 * 60 * 1000 },
  codePerIp: { max: 15, windowMs: 60 * 60 * 1000 },
  codeTotal: { max: 400, windowMs: 24 * 60 * 60 * 1000 },
  // New profile photos from one account (each one costs image processing).
  photoPerUser: { max: 20, windowMs: 60 * 60 * 1000 },
} satisfies Record<string, Limit>;

// Keys are hashed so personal data (IPs, emails) is not stored in plain text.
function hashKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

/** The client's IP as reported by the proxy in front of the app, if any. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * Returns how many minutes the caller must wait, or 0 if under the limit.
 */
export async function retryAfterMinutes(key: string, limit: Limit) {
  const since = new Date(Date.now() - limit.windowMs);
  const hits = await db.rateLimitHit.findMany({
    where: { key: hashKey(key), createdAt: { gt: since } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });
  if (hits.length < limit.max) return 0;
  // The window frees up when the oldest counted hit expires.
  const freeAt = hits[hits.length - limit.max].createdAt.getTime() + limit.windowMs;
  return Math.max(1, Math.ceil((freeAt - Date.now()) / 60000));
}

export async function recordHit(key: string) {
  await db.rateLimitHit.create({ data: { key: hashKey(key) } });
  // Housekeeping: drop rows older than the longest window.
  await db.rateLimitHit.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
}

export async function clearHits(key: string) {
  await db.rateLimitHit.deleteMany({ where: { key: hashKey(key) } });
}
