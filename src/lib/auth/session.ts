import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { authHref } from "@/lib/auth/next-path";
import { db } from "@/lib/db";
import { localePath } from "@/lib/i18n/config";
import { requestLocale } from "@/lib/i18n/request";

const COOKIE_NAME = "watchnest_session";
const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export type CurrentUser = {
  id: string;
  email: string;
  /** PENDING until they have entered the code from the email on /verify. */
  emailStatus: "OLD" | "PENDING" | "VERIFIED";
  username: string;
  /** False until they have picked a nick on /welcome. */
  nickChosen: boolean;
  avatarColor: string;
  photo: { id: string } | null;
  role: "USER" | "ADMIN";
};

// The cookie holds a random token; the database only stores its hash.
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Call only from Server Actions or Route Handlers (cookies can't be set while rendering).
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

  await db.session.create({ data: { id: hashToken(token), userId, expiresAt } });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true, // not readable from JavaScript, limits XSS damage
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // not sent on cross-site POSTs, helps against CSRF
    path: "/",
    expires: expiresAt,
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await db.session.deleteMany({ where: { id: hashToken(token) } });
  }
  cookieStore.delete(COOKIE_NAME);
}

// Returns the signed-in user, or null. Wrapped in React's cache() so several
// components in one request share a single database lookup.
// Reads cookies, so callers must render inside a <Suspense> boundary.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  // The expiry check depends on the current time and the session must be read
  // fresh from the database, so tell Next.js this must run at request time.
  await connection();

  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          emailStatus: true,
          username: true,
          nickChosen: true,
          avatarColor: true,
          photo: { select: { id: true } },
          role: true,
        },
      },
    },
  });
  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({ where: { id: session.id } });
    return null;
  }

  return session.user;
});

/** What a new user still has to do before using the account, or null. */
export function setupPage(user: CurrentUser): "/verify" | "/welcome" | null {
  if (user.emailStatus === "PENDING") return "/verify";
  return user.nickChosen ? null : "/welcome";
}

/** Sends users who haven't finished signing up to the step they are at. */
export async function finishSetup(user: CurrentUser, returnTo: string | null = null) {
  const page = setupPage(user);
  if (page) redirect(localePath(authHref(page, returnTo), await requestLocale()));
}

// For pages and actions that need a signed-in user with a checked email and a nick. `returnTo` is
// the page to come back to after logging in (the profile if left out).
export async function requireUser(returnTo: string | null = null): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(localePath(authHref("/login", returnTo), await requestLocale()));
  await finishSetup(user, returnTo);
  return user;
}

/** True if the user may use the admin pages and actions. */
export function isAdmin(user: CurrentUser | null): user is CurrentUser {
  return user?.role === "ADMIN" && !setupPage(user);
}

// For admin pages. Anyone else gets the normal 404 page, so the admin area
// doesn't reveal that it exists (a 403 "forbidden" would).
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!isAdmin(user)) notFound();
  return user;
}
