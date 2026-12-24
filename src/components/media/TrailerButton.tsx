"use client";

import { useRef, useState } from "react";
import { useText } from "@/components/i18n/LocaleProvider";
import type { Trailer } from "@/lib/tmdb/types";

// "Watch trailer" button that opens the YouTube trailer in a modal dialog.
//
// Nothing from YouTube loads until the button is pressed: the page stays fast
// and visitors aren't tracked by a third party just for opening a page. The
// privacy-enhanced youtube-nocookie.com domain is used (allowed in the CSP's
// frame-src). The native <dialog> gives focus trapping, Escape to close and
// returning focus to the button for free.
export function TrailerButton({ trailer, title }: { trailer: Trailer; title: string }) {
  const t = useText();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    setOpen(true);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover motion-safe:transition motion-safe:active:scale-95"
      >
        <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z" />
        </svg>
        {t.trailer.watch}
      </button>

      <dialog
        ref={dialogRef}
        aria-label={t.trailer.label(title)}
        // Unmount the iframe on close so the video stops playing.
        onClose={() => setOpen(false)}
        // A click on the dark backdrop (the dialog element itself) closes it.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto w-[min(64rem,calc(100vw-2rem))] overflow-visible bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      >
        <div className="relative">
          <button
            type="button"
            onClick={close}
            aria-label={t.trailer.close}
            className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
          <div className="aspect-video overflow-hidden rounded-xl bg-black shadow-2xl">
            {open && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}?autoplay=1&rel=0`}
                title={`${title}: ${trailer.name}`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full"
              />
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
