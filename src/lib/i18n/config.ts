// The languages of the site, and how they appear in addresses:
//   English  /discover      (no prefix, so links from before still work)
//   Turkish  /tr/discover
// Inside the app every page lives under app/[lang]; proxy.ts maps the public
// addresses to it.

export const LOCALES = ["en", "tr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers a language the visitor picked with the switch in the header. */
export const LOCALE_COOKIE = "lang";
/** Set by proxy.ts on every request, because Server Actions can't read the [lang] segment. */
export const LOCALE_HEADER = "x-locale";

/** For dates and numbers: 24 December 2026 / 24 Aralık 2026, 1,234 / 1.234. */
export const INTL_LOCALE: Record<Locale, string> = { en: "en-GB", tr: "tr-TR" };

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

/** "/tr/discover" -> "/discover". Addresses without a language stay as they are. */
export function stripLocale(path: string): string {
  const rest = path.replace(/^\/(?:en|tr)(?=[/?#]|$)/, "");
  return rest.startsWith("/") ? rest : `/${rest}`;
}

/** The address of a page in one language: ("/discover", "tr") -> "/tr/discover". */
export function localePath(path: string, locale: Locale): string {
  const plain = stripLocale(path);
  if (locale === DEFAULT_LOCALE) return plain;
  return plain === "/" ? `/${locale}` : `/${locale}${plain.replace(/^\/(?=[?#])/, "")}`;
}

/** Canonical link plus the same page in the other languages (hreflang), for search engines. */
export function pageAlternates(path: string, locale: Locale) {
  return {
    canonical: localePath(path, locale),
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, localePath(path, l)])),
      "x-default": localePath(path, DEFAULT_LOCALE),
    },
  };
}

export function formatNumber(value: number, locale: Locale) {
  return value.toLocaleString(INTL_LOCALE[locale]);
}

/** 7.9 in English, 7,9 in Turkish. */
export function formatRating(value: number, locale: Locale) {
  return value.toLocaleString(INTL_LOCALE[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** A user's own rating: "8" or "7.5" ("7,5" in Turkish). */
export function formatScore(value: number, locale: Locale) {
  return value.toLocaleString(INTL_LOCALE[locale], { maximumFractionDigits: 1 });
}

export function formatDate(date: Date, locale: Locale, month: "long" | "short" = "long") {
  return date.toLocaleDateString(INTL_LOCALE[locale], { day: "numeric", month, year: "numeric", timeZone: "UTC" });
}
