import "server-only";

import { cookies, headers } from "next/headers";
import { INTL_LOCALE, type Locale } from "@/lib/i18n/config";
import { getWatchRegions } from "@/lib/tmdb/tmdb";

// Which country's streaming services to show. By default the country the
// visitor is in: Vercel works it out from the IP address and puts it in a
// request header, so nothing is asked or stored. A visitor can pick another
// one (VPN, travelling), which is kept in a cookie.

export const REGION_COOKIE = "region";
/** For local development (no Vercel header) and countries TMDB has no data for. */
const FALLBACK_REGION = "TR";

export type VisitorRegion = {
  /** ISO code of the country to show, e.g. "LV". */
  region: string;
  /** Where the visitor is, or null if unknown. */
  detected: string | null;
  /** True when `region` was picked by hand. */
  chosen: boolean;
};

/** Reads the request, so callers must be inside <Suspense>. */
export async function getVisitorRegion(): Promise<VisitorRegion> {
  const [cookieStore, headerList, regions] = await Promise.all([cookies(), headers(), getWatchRegions()]);
  // Both values come from outside, so only countries on TMDB's list are accepted.
  const known = (code: string | null | undefined) => (code && regions.includes(code) ? code : null);
  const picked = known(cookieStore.get(REGION_COOKIE)?.value);
  const detected = known(headerList.get("x-vercel-ip-country"));
  return { region: picked ?? detected ?? FALLBACK_REGION, detected, chosen: picked !== null };
}

/** "LV" -> "Latvia" / "Letonya". */
export function regionName(code: string, locale: Locale) {
  return new Intl.DisplayNames(INTL_LOCALE[locale], { type: "region" }).of(code) ?? code;
}
