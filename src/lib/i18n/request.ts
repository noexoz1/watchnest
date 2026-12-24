import "server-only";

import { headers } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_HEADER, type Locale } from "./config";
import { textFor } from "./text";

// The language of the current request, for Server Actions (which can't read the
// [lang] route segment). proxy.ts sets the header from the page's address.
// It only picks a language, so it doesn't matter that a client could fake it.

export async function requestLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER);
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function requestText() {
  return textFor(await requestLocale());
}
