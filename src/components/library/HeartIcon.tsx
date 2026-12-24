// The heart for liked titles, filled or as an outline. Decorative, like the icons in icons.tsx.
export function HeartIcon({ filled, animate = false }: { filled: boolean; animate?: boolean }) {
  return (
    <svg
      key={String(filled)}
      aria-hidden
      viewBox="0 0 24 24"
      strokeWidth="2"
      strokeLinejoin="round"
      className={`h-4 w-4 ${filled ? "fill-rose-500 stroke-rose-500" : "fill-none stroke-current"} ${
        filled && animate ? "motion-safe:animate-pop" : ""
      }`}
    >
      <path d="M12 20.5C5.5 16 2.5 12.5 2.5 8.7 2.5 5.8 4.7 3.5 7.5 3.5c1.8 0 3.5 1 4.5 2.5 1-1.5 2.7-2.5 4.5-2.5 2.8 0 5 2.3 5 5.2 0 3.8-3 7.3-9.5 11.8z" />
    </svg>
  );
}
