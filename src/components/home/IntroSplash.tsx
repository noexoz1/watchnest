"use client";

import { useEffect, useRef } from "react";

// First-visit intro for the home page. Whether it plays is decided by
// BOOT_SCRIPT before the first paint (once per session, never with reduced
// motion); the animation itself is CSS (see globals.css), so it starts
// immediately. This component only lets people skip it and cleans up after.
//
// It is decorative (aria-hidden): the page underneath is already in the
// accessibility tree, and screen reader users aren't made to wait.

const LETTERS = ["W", "a", "t", "c", "h", "N", "e", "s", "t"];

export function IntroSplash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.intro) return;

    // Any key or click fades the intro out quickly instead of waiting.
    const skip = () => {
      if (root.dataset.intro === "play") root.dataset.intro = "skip";
    };
    // Once it has faded out, drop the attribute so the intro doesn't replay
    // when the user navigates back to the home page.
    const onEnd = (event: AnimationEvent) => {
      if (event.animationName === "intro-out") delete root.dataset.intro;
    };

    const el = ref.current;
    el?.addEventListener("animationend", onEnd);
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    return () => {
      el?.removeEventListener("animationend", onEnd);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="intro-splash fixed inset-0 z-[60] flex-col items-center justify-center gap-4 bg-background"
    >
      <p className="font-display text-7xl tracking-wide sm:text-9xl">
        {LETTERS.map((letter, i) => (
          <span
            key={i}
            className={i >= 5 ? "intro-letter text-accent-text" : "intro-letter"}
            style={{ "--i": i } as React.CSSProperties}
          >
            {letter}
          </span>
        ))}
      </p>
      <div className="intro-bar h-1 w-40 rounded-full bg-accent sm:w-64" />
      <p className="intro-tagline text-sm text-muted sm:text-base">Every movie and series, in one place.</p>
      <p className="intro-tagline absolute bottom-8 text-xs text-muted">Press any key to skip</p>
    </div>
  );
}
