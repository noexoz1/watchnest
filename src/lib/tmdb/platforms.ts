import "server-only";

import { getProviderLogos } from "./tmdb";

// Streaming services shown in the "Platforms" menu. Picked by hand rather than
// taking TMDB's list as is: in Turkey that list also contains video stores and
// niche services (e.g. "JustWatch TV Beta"), and some big services have almost
// no catalogue data there (Apple TV+: 0 titles, puhutv: 13). Every service
// below had at least ~70 titles listed on 4 Dec 2026.
//
// Apple TV is the exception: it is popular, but TMDB's Turkish data files its
// shows under the "Apple TV Store" entry and misses most of them (Ted Lasso,
// Slow Horses...). So its page uses the US catalogue, where the data is
// complete; Apple's own shows are the same in every country.
const PLATFORMS: Omit<Platform, "logoPath">[] = [
  { id: 8, slug: "netflix", name: "Netflix", region: "TR" },
  { id: 119, slug: "prime-video", name: "Prime Video", region: "TR" },
  { id: 337, slug: "disney-plus", name: "Disney+", region: "TR" },
  { id: 1899, slug: "hbo-max", name: "HBO Max", region: "TR" },
  { id: 350, slug: "apple-tv", name: "Apple TV", region: "US" },
  { id: 1904, slug: "tv-plus", name: "TV+", region: "TR" },
  { id: 1826, slug: "tod", name: "TOD", region: "TR" },
  { id: 11, slug: "mubi", name: "MUBI", region: "TR" },
  { id: 283, slug: "crunchyroll", name: "Crunchyroll", region: "TR" },
  { id: 1791, slug: "exxen", name: "Exxen", region: "TR" },
];

export const REGION_NAMES: Record<string, string> = { TR: "Turkey", US: "the US" };

export type Platform = {
  id: number;
  slug: string;
  name: string;
  /** Country whose catalogue is listed (TMDB watch region). */
  region: "TR" | "US";
  logoPath: string | null;
};

export async function getPlatforms(): Promise<Platform[]> {
  const logos = await getProviderLogos();
  return PLATFORMS.map((p) => ({ ...p, logoPath: logos[p.id] ?? null }));
}

export async function findPlatform(slug: string): Promise<Platform | null> {
  return (await getPlatforms()).find((p) => p.slug === slug) ?? null;
}
