// Avatar colours users can pick from. A fixed list, stored by key: users can't
// inject arbitrary CSS, and every colour was checked to keep the initial letter
// readable (white text at least 4.5:1, dark text on amber 11.9:1).
export const AVATAR_COLORS = {
  amber: "bg-amber-400 text-zinc-950",
  orange: "bg-orange-700 text-white",
  rose: "bg-rose-600 text-white",
  pink: "bg-pink-700 text-white",
  violet: "bg-violet-600 text-white",
  sky: "bg-sky-700 text-white",
  emerald: "bg-emerald-700 text-white",
  zinc: "bg-zinc-700 text-white",
} as const;

export type AvatarColor = keyof typeof AVATAR_COLORS;

export const AVATAR_COLOR_KEYS = Object.keys(AVATAR_COLORS) as [AvatarColor, ...AvatarColor[]];

export const DISPLAY_NAME_MAX = 40;

/** Older rows or unknown values fall back to the default colour. */
export function avatarColor(value: string | null | undefined): AvatarColor {
  return value && value in AVATAR_COLORS ? (value as AvatarColor) : "amber";
}

/** Longest side of the square the browser sends, and of the one we store. */
export const PHOTO_UPLOAD_SIZE = 512;
export const PHOTO_STORED_SIZE = 320;
/** Server Actions accept 1 MB in total; this leaves room for the rest of the request. */
export const PHOTO_MAX_BYTES = 900_000;

/** Address of a profile photo, served by src/app/avatars/[file]/route.ts. */
export function photoUrl(photo: { id: string } | null | undefined) {
  return photo ? `/avatars/${photo.id}.webp` : null;
}

/** The name shown on the site: the display name if set, otherwise the username. */
export function shownName(user: { username: string; displayName: string | null }) {
  return user.displayName || user.username;
}
