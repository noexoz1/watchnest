"use client";

import { useEffect, useRef, useState } from "react";
import { useText } from "@/components/i18n/LocaleProvider";

// Sideways-scrolling list with previous/next buttons on larger screens. On
// phones people swipe, so the buttons are hidden there. The cards are server
// components passed in as children.
export function RowScroller({ label, children }: { label: string; children: React.ReactNode }) {
  const t = useText();
  const listRef = useRef<HTMLUListElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () =>
      setCanScroll({
        back: list.scrollLeft > 4,
        forward: list.scrollLeft + list.clientWidth < list.scrollWidth - 4,
      });
    update();
    list.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);

  function scroll(direction: 1 | -1) {
    const list = listRef.current;
    if (!list) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: direction * list.clientWidth * 0.85, behavior: smooth ? "smooth" : "auto" });
  }

  const button =
    "absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-background/85 text-foreground shadow-lg backdrop-blur transition hover:bg-surface-2 sm:flex opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100";

  return (
    <div className="group/row relative">
      {/* py gives lifted/tilted cards room: a scrolling list also clips vertically. */}
      <ul
        ref={listRef}
        className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:scroll-px-0 sm:mx-0 sm:px-0"
      >
        {children}
      </ul>
      {canScroll.back && (
        <button type="button" aria-label={t.scroll.back(label)} onClick={() => scroll(-1)} className={`${button} -left-4`}>
          <Chevron direction="left" />
        </button>
      )}
      {canScroll.forward && (
        <button type="button" aria-label={t.scroll.forward(label)} onClick={() => scroll(1)} className={`${button} -right-4`}>
          <Chevron direction="right" />
        </button>
      )}
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
    </svg>
  );
}
