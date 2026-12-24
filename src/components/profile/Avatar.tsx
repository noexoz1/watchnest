import Image from "next/image";
import { AVATAR_COLORS, avatarColor, photoUrl } from "@/lib/profile";

const SIZES = {
  sm: "h-7 w-7 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-20 w-20 text-3xl",
} as const;

// The user's photo, or a coloured circle with the first letter of their name.
// The letter stays underneath the photo, so it shows if the photo can't load.
// Decorative: the name is always written next to it, so screen readers skip it.
export function Avatar({
  name,
  color,
  photo,
  size = "md",
}: {
  name: string;
  color: string | null | undefined;
  photo: { id: string } | null;
  size?: keyof typeof SIZES;
}) {
  // Array.from splits by character, so a name starting with an emoji or an
  // accented letter isn't cut in half.
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase("en") ?? "?";
  const src = photoUrl(photo);
  // Behind a photo the circle is a quiet grey: the user's colour would show as
  // a thin coloured line around the round edge.
  const colours = src ? "bg-surface-2 text-foreground" : AVATAR_COLORS[avatarColor(color)];
  return (
    <span
      aria-hidden
      className={`relative inline-flex overflow-hidden shrink-0 select-none items-center justify-center rounded-full font-semibold ${SIZES[size]} ${colours}`}
    >
      {initial}
      {/* Already small, so it skips Next.js's image resizing. */}
      {src && <Image key={src} src={src} alt="" fill unoptimized className="object-cover" />}
    </span>
  );
}
