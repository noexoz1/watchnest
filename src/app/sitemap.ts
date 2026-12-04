import type { MetadataRoute } from "next";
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
    getTrending(),
    getPopular("movie"),
    getPopular("tv"),
    getGenres("movie"),
    getGenres("tv"),
    getPlatforms(),
  ]);

  const seen = new Set<string>();
  const titles = [...trending, ...popularMovies, ...popularSeries].flatMap((item) => {
    const path = mediaPath(item.mediaType, item.id, item.title);
    if (seen.has(path)) return [];
    seen.add(path);
    return [{ url: absoluteUrl(path), changeFrequency: "weekly" as const, priority: 0.7 }];
  });

  // Genre and platform pages: their lists change daily as titles come and go.
  const browse = [
    "/discover",
    ...movieGenres.map((g) => `/discover/movie/${g.slug}`),
    ...tvGenres.map((g) => `/discover/tv/${g.slug}`),
    "/platforms",
    ...platforms.map((p) => `/platforms/${p.slug}`),
  ].map((path) => ({ url: absoluteUrl(path), changeFrequency: "daily" as const, priority: 0.8 }));

  return [{ url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 }, ...browse, ...titles];
}
