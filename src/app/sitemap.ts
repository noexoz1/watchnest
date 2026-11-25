import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";
import { getPopular, getTrending } from "@/lib/tmdb/tmdb";
import { mediaPath } from "@/lib/tmdb/urls";

// Lists the home page plus currently trending and popular titles, so search
// engines discover detail pages without having to crawl the whole site.
// The TMDB lists are cached for hours, so this stays cheap to generate.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [trending, popularMovies, popularSeries] = await Promise.all([
    getTrending(),
    getPopular("movie"),
    getPopular("tv"),
  ]);

  const seen = new Set<string>();
  const titles = [...trending, ...popularMovies, ...popularSeries].flatMap((item) => {
    const path = mediaPath(item.mediaType, item.id, item.title);
    if (seen.has(path)) return [];
    seen.add(path);
    return [{ url: absoluteUrl(path), changeFrequency: "weekly" as const, priority: 0.7 }];
  });

  return [{ url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 }, ...titles];
}
