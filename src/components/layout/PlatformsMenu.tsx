"use client";

import Image from "next/image";
import Link from "@/components/i18n/Link";
import { useText } from "@/components/i18n/LocaleProvider";
import { useId } from "react";
import { useDisclosure } from "./useDisclosure";

export type MenuPlatform = { slug: string; name: string; logo: string | null };

// "Platforms" button in the header that opens a list of streaming services
// with their logos. It follows the WAI-ARIA disclosure pattern (a button with
// aria-expanded that shows a list of links) rather than role="menu", which
// is meant for application-style menus and changes how screen readers and the
// keyboard behave. Closes on Escape, on a click outside, when focus leaves it,
// and when a platform is picked.
export function PlatformsMenu({ platforms }: { platforms: MenuPlatform[] }) {
  const t = useText();
  const { open, setOpen, rootRef, buttonRef, onBlur } = useDisclosure();
  const panelId = useId();

  return (
    <div ref={rootRef} className="relative" onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1 rounded-md px-3 py-2 text-sm hover:bg-surface-2 aria-expanded:bg-surface-2"
      >
        {t.header.platforms}
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className={`motion-safe:transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute left-0 top-full z-50 mt-2 max-h-[70vh] w-64 origin-top-left overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-2xl shadow-black/40 motion-safe:animate-menu-in"
      >
        <ul>
          {platforms.map((p, i) => (
            <li key={p.slug} className="motion-safe:animate-menu-item" style={{ "--i": i } as React.CSSProperties}>
              <Link
                href={`/platforms/${p.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2"
              >
                {p.logo ? (
                  <Image src={p.logo} alt="" width={32} height={32} className="rounded-lg" />
                ) : (
                  <span aria-hidden className="h-8 w-8 rounded-lg bg-surface-2" />
                )}
                {p.name}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/platforms"
          onClick={() => setOpen(false)}
          className="mt-1 block rounded-lg border-t border-line px-2 pb-1.5 pt-2.5 text-sm text-muted hover:text-foreground"
        >
          {t.header.allPlatforms}
        </Link>
      </div>
    </div>
  );
}
