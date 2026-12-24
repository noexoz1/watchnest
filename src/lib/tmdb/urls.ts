import type { MediaType } from "./types";

const IMAGE_BASE = "https://image.tmdb.org/t/p";

export type ImageSize = "w92" | "w185" | "w342" | "w500" | "w780" | "w1280" | "original";

export function tmdbImage(path: string | null, size: ImageSize): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

// Readable, keyword-rich URLs for SEO: /movie/550-fight-club
export function slugify(title: string) {
  return title
    .replace(/ı/g, "i") // the one Turkish letter that normalize() leaves alone
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** `title`: the English title (or MediaSummary.slug), so a title has one address per language. */
export function mediaPath(mediaType: MediaType, id: number, title: string) {
  const slug = slugify(title);
  return `/${mediaType}/${slug ? `${id}-${slug}` : id}`;
}

/** Reads the numeric TMDB id from a "550-fight-club" style URL segment. */
export function parseMediaId(segment: string): number | null {
  const match = /^(\d+)(?:-|$)/.exec(segment);
  return match ? Number(match[1]) : null;
}
