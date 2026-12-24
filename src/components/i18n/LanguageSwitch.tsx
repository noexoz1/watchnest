"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useId } from "react";
import { useDisclosure } from "@/components/layout/useDisclosure";
import { LOCALE_COOKIE, LOCALES, localePath, type Locale } from "@/lib/i18n/config";
import { Flag } from "./Flag";
import { useLocale, useText } from "./LocaleProvider";

// Read out by screen readers after the short code.
const NAMES: Record<Locale, string> = { en: "English", tr: "Türkçe" };

// Header button with the current language; it opens a list to pick another one.
// Picking opens the same page in that language and remembers the choice, so
// proxy.ts doesn't send the visitor back to their browser's language.
export function LanguageSwitch() {
  // Suspense, because the URL isn't known when the page is prerendered.
  return (
    <Suspense fallback={<span aria-hidden className="h-9 w-8 sm:w-9" />}>
      <LanguageMenu />
    </Suspense>
  );
}

function LanguageMenu() {
  const locale = useLocale();
  const t = useText();
  const { open, setOpen, rootRef, buttonRef, onBlur } = useDisclosure();
  const panelId = useId();
  const pathname = usePathname();
  const query = useSearchParams().toString();

  return (
    <div ref={rootRef} className="relative" onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        title={t.header.language}
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 w-8 items-center justify-center rounded-md text-sm font-medium text-muted hover:bg-surface-2 hover:text-foreground aria-expanded:bg-surface-2 aria-expanded:text-foreground sm:w-9"
      >
        {locale.toUpperCase()}
        <span className="sr-only">, {t.header.language}</span>
      </button>
      <ul
        id={panelId}
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 flex origin-top-right flex-col gap-0.5 rounded-lg border border-line bg-surface p-1 shadow-2xl shadow-black/40 motion-safe:animate-menu-in"
      >
        {LOCALES.map((option) => (
          <li key={option}>
            {/* A plain <a>: the language is part of the root layout (<html lang>), so the page loads anew. */}
            <a
              href={localePath(pathname, option) + (query ? `?${query}` : "")}
              lang={option}
              title={NAMES[option]}
              hrefLang={option}
              aria-current={option === locale ? "true" : undefined}
              onClick={(event) => {
                document.cookie = `${LOCALE_COOKIE}=${option}; path=/; max-age=31536000; samesite=lax`;
                setOpen(false);
                if (option === locale) event.preventDefault(); // already here: no reload
              }}
              className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-muted hover:bg-surface-2 hover:text-foreground aria-[current]:bg-surface-2 aria-[current]:font-semibold aria-[current]:text-foreground"
            >
              <Flag locale={option} />
              {option.toUpperCase()}
              <span className="sr-only">, {NAMES[option]}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
