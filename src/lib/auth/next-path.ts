import { stripLocale } from "@/lib/i18n/config";

// The "?next=" address: the page to return to after logging in or signing up.
// It travels in the URL, so anyone can put anything in it. Without this check
// a link such as /login?next=https://evil.example would send people to someone
// else's site straight after they logged in (an "open redirect").

const BASE = "http://watchnest.invalid"; // only used to parse relative addresses
const AUTH_PAGES = ["/login", "/register", "/verify", "/welcome"];

/** The address if it is a page on this site, otherwise null. */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 512) return null;

  // Parsed the way a browser would, which catches disguised addresses such as
  // "//evil.example", "/\evil.example" and "/<tab>/evil.example".
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) return null;
  // "/.//evil.example" only becomes "//evil.example" once it has been parsed.
  if (url.pathname.startsWith("//")) return null;
  if (AUTH_PAGES.includes(stripLocale(url.pathname))) return null;
  return url.pathname + url.search + url.hash;
}

/** A link to the login, sign-up, code or nick page that remembers where the visitor was. Add the language with localePath(). */
export function authHref(page: "/login" | "/register" | "/verify" | "/welcome", from: string | null): string {
  const next = safeNextPath(from);
  // From the home page there is nothing to return to; the profile is more useful.
  return next && stripLocale(next) !== "/" ? `${page}?next=${encodeURIComponent(next)}` : page;
}
