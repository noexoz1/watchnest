import type { MetadataRoute } from "next";
import { DEFAULT_LOCALE, LOCALES, localePath } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/site";
import { getPlatforms } from "@/lib/tmdb/platforms";
import { getGenres, getPopular, getTrending } from "@/lib/tmdb/tmdb";
import { mediaPath } from "@/lib/tmdb/urls";

// Lists the home page, the genre and platform pages, and currently trending
// and popular titles, so search engines discover detail pages without having
// to crawl the whole site.
// The TMDB lists are cached for hours, so this stays cheap to generate.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [trending, popularMovies, popularSeries, movieGenres, tvGenres, platforms] = await Promise.all([
    getTrending(DEFAULT_LOCALE),
    getPopular("movie", DEFAULT_LOCALE),
    getPopular("tv", DEFAULT_LOCALE),
    getGenres("movie", DEFAULT_LOCALE),
    getGenres("tv", DEFAULT_LOCALE),
    getPlatforms("US"), // search engines mostly visit from there
  ]);

  const seen = new Set<string>();
  const titles = [...trending, ...popularMovies, ...popularSeries].flatMap((item) => {
    const path = mediaPath(item.mediaType, item.id, item.slug);
    if (seen.has(path)) return [];
    seen.add(path);
    return everyLanguage(path, { changeFrequency: "weekly", priority: 0.7 });
  });

  // Genre and platform pages: their lists change daily as titles come and go.
  const browse = [
    "/discover",
    ...movieGenres.map((g) => `/discover/movie/${g.slug}`),
    ...tvGenres.map((g) => `/discover/tv/${g.slug}`),
    "/platforms",
    ...platforms.map((p) => `/platforms/${p.slug}`),
  ].flatMap((path) => everyLanguage(path, { changeFrequency: "daily", priority: 0.8 }));

  return [...everyLanguage("/", { changeFrequency: "daily", priority: 1 }), ...browse, ...titles];
}

// One entry per language, each naming the others (hreflang), so a search engine
// shows Turkish visitors the Turkish page.
function everyLanguage(path: string, rest: Pick<MetadataRoute.Sitemap[number], "changeFrequency" | "priority">) {
  const languages = Object.fromEntries(LOCALES.map((l) => [l, absoluteUrl(localePath(path, l))]));
  return LOCALES.map((l) => ({ url: languages[l], ...rest, alternates: { languages } }));
}
