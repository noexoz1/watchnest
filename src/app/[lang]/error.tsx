"use client";

import { useText } from "@/components/i18n/LocaleProvider";

// Shown when something fails while rendering a page, e.g. TMDB is unreachable.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useText();
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">{t.error.title}</h1>
      <p className="mt-3 text-muted">
        {t.error.text}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover"
      >
        {t.error.retry}
      </button>
    </div>
  );
}
