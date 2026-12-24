"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { setRegion } from "@/app/actions/region";
import { useText } from "@/components/i18n/LocaleProvider";

// Small pill with the country whose streaming services are shown. A normal
// <select> lies invisibly over it: phones open their own list, and typing a
// letter jumps to a country. The pill is drawn separately because a <select>
// is always as wide as its longest option.
export function RegionSelect({
  current,
  detectedName,
  countries,
}: {
  /** A country code, or "" for the visitor's own country. */
  current: string;
  detectedName: string | null;
  countries: { code: string; name: string }[];
}) {
  const t = useText();
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useOptimistic(current);
  const [pending, startTransition] = useTransition();
  const shown = value === "" ? detectedName : countries.find((c) => c.code === value)?.name;

  const change = (code: string) =>
    startTransition(async () => {
      setValue(code);
      await setRegion(code);
      // Another country's list can be shorter, so start again at page 1.
      const query = new URLSearchParams(window.location.search);
      if (query.has("page")) {
        query.delete("page");
        const rest = query.toString();
        router.replace(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
      }
    });

  return (
    <span
      aria-busy={pending}
      className="relative inline-flex max-w-full items-center gap-1.5 rounded-full border border-line-strong px-3 py-1 text-sm font-normal hover:bg-surface-2 has-focus-visible:ring-2 has-focus-visible:ring-focus"
    >
      <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted">
        <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </svg>
      <span aria-hidden className="truncate">{shown}</span>
      <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0">
        <path d="m6 9 6 6 6-6" />
      </svg>
      <select
        aria-label={t.region.label}
        value={value}
        onChange={(event) => change(event.target.value)}
        className="absolute inset-0 w-full cursor-pointer appearance-none bg-surface text-base text-foreground opacity-0"
      >
        {detectedName && <option value="">{t.region.automatic(detectedName)}</option>}
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
    </span>
  );
}
