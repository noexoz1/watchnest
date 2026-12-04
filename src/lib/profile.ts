// Avatar colours users can pick from. A fixed list, stored by key: users can't
// inject arbitrary CSS, and every colour was checked to keep the initial letter
// readable (white text at least 4.5:1, dark text on amber 11.9:1).
export const AVATAR_COLORS = {
  amber: { label: "Amber", className: "bg-amber-400 text-zinc-950" },
  orange: { label: "Orange", className: "bg-orange-700 text-white" },
  rose: { label: "Rose", className: "bg-rose-600 text-white" },
  pink: { label: "Pink", className: "bg-pink-700 text-white" },
  violet: { label: "Violet", className: "bg-violet-600 text-white" },
  sky: { label: "Blue", className: "bg-sky-700 text-white" },
  emerald: { label: "Green", className: "bg-emerald-700 text-white" },
  zinc: { label: "Graphite", className: "bg-zinc-700 text-white" },
} as const;

export type AvatarColor = keyof typeof AVATAR_COLORS;

export const AVATAR_COLOR_KEYS = Object.keys(AVATAR_COLORS) as [AvatarColor, ...AvatarColor[]];

export const DISPLAY_NAME_MAX = 40;

/** Older rows or unknown values fall back to the default colour. */
export function avatarColor(value: string | null | undefined): AvatarColor {
  return value && value in AVATAR_COLORS ? (value as AvatarColor) : "amber";
}

/** The name shown on the site: the display name if set, otherwise the username. */
export function shownName(user: { username: string; displayName: string | null }) {
  return user.displayName || user.username;
}
