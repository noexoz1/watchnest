import "server-only";

import { getStreamingServices } from "./tmdb";

// Streaming services shown in the "Platforms" menu. Picked by hand rather than
// taking TMDB's lists as they are: those also contain video stores, add-on
// channels and niche services (over 200 entries in Germany). Each visitor sees
// the ones TMDB lists for their country, in this order. Measured on 24 Dec 2026
// for every country; services with almost no titles in many of theirs (Discovery+, Shahid) are left out.
//
// Some services have several TMDB ids, for example Prime Video has its own in
// the US, the UK, Germany, Austria and Japan.
const SERVICES: { slug: string; name: string; ids: number[] }[] = [
  { slug: "netflix", name: "Netflix", ids: [8] },
  { slug: "prime-video", name: "Prime Video", ids: [9, 119] },
  { slug: "disney-plus", name: "Disney+", ids: [337] },
  { slug: "hbo-max", name: "HBO Max", ids: [1899] },
  { slug: "apple-tv", name: "Apple TV", ids: [350] },
  { slug: "hulu", name: "Hulu", ids: [15] },
  { slug: "peacock", name: "Peacock", ids: [386, 387] },
  { slug: "paramount-plus", name: "Paramount+", ids: [531, 2303, 2304, 2616] },
  { slug: "skyshowtime", name: "SkyShowtime", ids: [1773] },
  { slug: "go3", name: "Go3", ids: [373] },
  { slug: "viaplay", name: "Viaplay", ids: [76] },
  { slug: "now", name: "NOW", ids: [39, 591] },
  { slug: "bbc-iplayer", name: "BBC iPlayer", ids: [38] },
  { slug: "itvx", name: "ITVX", ids: [41] },
  { slug: "wow", name: "WOW", ids: [30] },
  { slug: "rtl-plus", name: "RTL+", ids: [2750] },
  { slug: "joyn", name: "Joyn", ids: [304, 421] },
  { slug: "canal-plus", name: "Canal+", ids: [381, 2101] },
  { slug: "movistar-plus", name: "Movistar Plus+", ids: [2241] },
  { slug: "filmin", name: "Filmin", ids: [63, 64] },
  { slug: "videoland", name: "Videoland", ids: [72] },
  { slug: "voyo", name: "Voyo", ids: [627] },
  { slug: "tv-2-play", name: "TV 2 Play", ids: [383, 431] },
  { slug: "crave", name: "Crave", ids: [230] },
  { slug: "stan", name: "Stan", ids: [21] },
  { slug: "binge", name: "BINGE", ids: [385] },
  { slug: "globoplay", name: "Globoplay", ids: [307] },
  { slug: "vix", name: "ViX", ids: [457] },
  { slug: "jiohotstar", name: "JioHotstar", ids: [2336] },
  { slug: "sony-liv", name: "Sony LIV", ids: [237] },
  { slug: "u-next", name: "U-NEXT", ids: [84] },
  { slug: "tving", name: "TVING", ids: [1883] },
  { slug: "wavve", name: "wavve", ids: [356] },
  { slug: "viu", name: "Viu", ids: [158] },
  { slug: "osn-plus", name: "OSN+", ids: [629] },
  { slug: "tv-plus", name: "TV+", ids: [1904] },
  { slug: "tod", name: "TOD", ids: [1826, 1750] },
  { slug: "mubi", name: "MUBI", ids: [11] },
  { slug: "crunchyroll", name: "Crunchyroll", ids: [283] },
  { slug: "exxen", name: "Exxen", ids: [1791] },
];

export const PLATFORM_SLUGS = SERVICES.map((s) => s.slug);

export type PlatformInfo = { slug: string; name: string; logoPath: string | null };

export type Platform = PlatformInfo & {
  /** The service's TMDB ids in this country. */
  ids: number[];
  /** Country whose catalogue is listed: the visitor's, except for Apple TV below. */
  catalogue: string;
};

/** The streaming services of one country. */
export async function getPlatforms(region: string): Promise<Platform[]> {
  const known = await getStreamingServices();
  return SERVICES.flatMap(({ slug, name, ids }) => {
    const logoPath = logoOf(ids, known);
    const local = ids.filter((id) => known[id]?.countries.includes(region));
    if (local.length > 0) return [{ slug, name, logoPath, ids: local, catalogue: region }];
    // Apple TV works almost everywhere, but for some countries (Turkey is one)
    // TMDB files its shows under the "Apple TV Store" and misses most of them.
    // There the complete US catalogue is used; Apple's own shows are the same
    // in every country.
    return slug === "apple-tv" ? [{ slug, name, logoPath, ids, catalogue: "US" }] : [];
  });
}

/** Name and logo of a service, whether or not it exists in the visitor's country. */
export async function findPlatform(slug: string): Promise<PlatformInfo | null> {
  const service = SERVICES.find((s) => s.slug === slug);
  if (!service) return null;
  return { slug, name: service.name, logoPath: logoOf(service.ids, await getStreamingServices()) };
}

function logoOf(ids: number[], known: Awaited<ReturnType<typeof getStreamingServices>>) {
  return ids.map((id) => known[id]?.logoPath).find(Boolean) ?? null;
}
