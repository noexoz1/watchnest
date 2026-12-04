"use client";

import { useEffect } from "react";

// Tilt-towards-the-pointer effect for every element marked `data-tilt`.
//
// One listener for the whole page instead of one component per card: the
// cards stay server-rendered with no JavaScript of their own. A first version
// gave each of the ~54 cards its own motion springs, and Lighthouse showed it
// cost the home page ~0.5 s of main-thread time on a mid-range phone.
//
// It only writes CSS variables (--rx, --ry, --sx, --sy); globals.css turns
// them into the 3D rotation and the light reflection. Mouse only, and the CSS
// switches the effect off for people who prefer reduced motion.
export function TiltLayer() {
  useEffect(() => {
    let active: HTMLElement | null = null;
    let frame = 0;

    const reset = (el: HTMLElement) => {
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = (event.target as Element | null)?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (active && active !== target) reset(active);
      active = target;
      if (!target) return;

      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = target.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width; // 0–1
        const y = (event.clientY - box.top) / box.height;
        target.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
        target.style.setProperty("--rx", `${(0.5 - y) * 18}deg`);
        target.style.setProperty("--sx", `${x * 100}%`);
        target.style.setProperty("--sy", `${y * 100}%`);
      });
    };

    const onLeave = () => {
      if (active) reset(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return null;
}
