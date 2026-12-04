import "server-only";

import { getProviderLogos } from "./tmdb";

// Streaming services shown in the "Platforms" menu. Picked by hand rather than
// taking TMDB's list as is: in Turkey that list also contains video stores and
// niche services (e.g. "JustWatch TV Beta"), and some big services have almost
// no catalogue data there (Apple TV+: 0 titles, puhutv: 13). Every service
// below had at least ~70 titles listed on 4 Dec 2026.
const PLATFORMS = [
  { id: 8, slug: "netflix", name: "Netflix" },
  { id: 119, slug: "prime-video", name: "Prime Video" },
  { id: 337, slug: "disney-plus", name: "Disney+" },
  { id: 1899, slug: "hbo-max", name: "HBO Max" },
  { id: 1904, slug: "tv-plus", name: "TV+" },
  { id: 1826, slug: "tod", name: "TOD" },
  { id: 11, slug: "mubi", name: "MUBI" },
  { id: 283, slug: "crunchyroll", name: "Crunchyroll" },
  { id: 1791, slug: "exxen", name: "Exxen" },
] as const;

export type Platform = { id: number; slug: string; name: string; logoPath: string | null };

export async function getPlatforms(): Promise<Platform[]> {
  const logos = await getProviderLogos();
  return PLATFORMS.map((p) => ({ ...p, logoPath: logos[p.id] ?? null }));
}

export async function findPlatform(slug: string): Promise<Platform | null> {
  return (await getPlatforms()).find((p) => p.slug === slug) ?? null;
}
