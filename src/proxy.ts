import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, LOCALE_HEADER, localePath, stripLocale, type Locale } from "@/lib/i18n/config";

// Runs before every page and connects the public addresses to app/[lang]:
//   /tr/discover  is used as it is
//   /discover     is shown from /en/discover; the address bar doesn't change
//   /en/discover  redirects to /discover, so each page has only one address
// First-time visitors whose browser prefers Turkish are sent to /tr.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const prefix = pathname.split("/")[1];

  if (prefix === DEFAULT_LOCALE) return redirectTo(request, DEFAULT_LOCALE, 308);
  if (isLocale(prefix)) {
    return NextResponse.next({ request: { headers: withLocale(request, prefix) } });
  }
  if (prefersTurkish(request)) return redirectTo(request, "tr", 307);

  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, { request: { headers: withLocale(request, DEFAULT_LOCALE) } });
}

function withLocale(request: NextRequest, locale: Locale) {
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  return headers;
}

function redirectTo(request: NextRequest, locale: Locale, status: 307 | 308) {
  const url = request.nextUrl.clone();
  // Only one leading slash: a redirect to "//evil.example" would leave the site.
  url.pathname = localePath(stripLocale(url.pathname).replace(/^\/+/, "/"), locale);
  return NextResponse.redirect(url, status);
}

// Only for a page opened in the browser (not for data requests or form posts),
// and never against a choice made with the language switch.
function prefersTurkish(request: NextRequest) {
  if (request.method !== "GET" || request.headers.get("sec-fetch-dest") !== "document") return false;
  if (request.cookies.has(LOCALE_COOKIE)) return false;
  // Browsers list languages in order of preference: "tr-TR,tr;q=0.9,en;q=0.7".
  const languages = (request.headers.get("accept-language") ?? "").toLowerCase().split(",");
  return languages.map((entry) => entry.trim().slice(0, 2)).find(isLocale) === "tr";
}

export const config = {
  // Everything except Next's own files and anything with a file extension (images, sitemap.xml...).
  matcher: ["/((?!_next|_vercel|.*\\..*).*)"],
};
