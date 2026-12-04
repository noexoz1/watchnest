"use client";

import { useEffect, useRef } from "react";

// Sideways-scrolling row of choices (genres, platforms). On load it scrolls the
// selected one (aria-current) into the middle, otherwise a choice near the end
// of the list would be selected but out of sight.
export function ChipScroller({
  label,
  current,
  className = "",
  children,
}: {
  label: string;
  /** Changes when another choice is selected, so the row scrolls again. */
  current: string;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = ref.current;
    const selected = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !selected) return;
    // Only the row scrolls; scrollIntoView() could also move the page itself.
    nav.scrollLeft = Math.max(0, selected.offsetLeft - (nav.clientWidth - selected.offsetWidth) / 2);
  }, [current]);

  return (
    <nav ref={ref} aria-label={label} className={`relative -mx-4 overflow-x-auto px-4 py-2 ${className}`}>
      {children}
    </nav>
  );
}
