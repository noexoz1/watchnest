"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

// Moves the hero backdrop at a slower speed than the page while scrolling,
// which adds depth. The image itself is rendered on the server and passed in
// as children; this wrapper only adds the scroll-linked offset.
export function ParallaxBackdrop({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  // 0–600px of page scroll moves the image 0–180px down (30% speed).
  const y = useTransform(scrollY, [0, 600], [0, 180], { clamp: true });

  return (
    <motion.div aria-hidden className="absolute inset-0 -z-20" style={reduceMotion ? undefined : { y }}>
      {children}
    </motion.div>
  );
}
