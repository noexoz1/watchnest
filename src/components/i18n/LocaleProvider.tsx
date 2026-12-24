"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { uiEn } from "@/lib/i18n/ui.en";
import { uiTr } from "@/lib/i18n/ui.tr";

// Tells Client Components which language the page is in. The root layout sets it.
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useText() {
  return useLocale() === "tr" ? uiTr : uiEn;
}
