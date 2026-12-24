import { lang } from "next/root-params";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { textFor } from "./text";

// The language of the page being rendered, from the [lang] part of its route.
// For Server Components only; Server Actions use request.ts.

export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getText() {
  return textFor(await getLocale());
}
