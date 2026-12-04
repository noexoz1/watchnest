import { AVATAR_COLORS, avatarColor } from "@/lib/profile";

const SIZES = {
  sm: "h-7 w-7 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-20 w-20 text-3xl",
} as const;

// A coloured circle with the first letter of the user's name. Decorative: the
// name is always written next to it, so screen readers skip the circle.
export function Avatar({
  name,
  color,
  size = "md",
}: {
  name: string;
  color: string | null | undefined;
  size?: keyof typeof SIZES;
}) {
  // Array.from splits by character, so a name starting with an emoji or an
  // accented letter isn't cut in half.
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase("en") ?? "?";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold ${SIZES[size]} ${AVATAR_COLORS[avatarColor(color)].className}`}
    >
      {initial}
    </span>
  );
}
