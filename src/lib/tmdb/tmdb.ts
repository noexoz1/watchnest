import "server-only";

import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import { DAY_MS } from "@/lib/site-day";
import type {
  DiscoverSort,
  Genre,
  MediaDetails,
  MediaSummary,
  MediaType,
  SearchResults,
  Trailer,
  WatchProvider,
  WatchProviders,
} from "./types";
import { slugify } from "./urls";

// All TMDB calls happen on the server: the access token never reaches the
// browser, and responses are cached so repeat visits don't hit the API again.
const API_BASE = "https://api.themoviedb.org/3";

class TmdbNotFoundError extends Error {}

const TMDB_LANGUAGE: Record<Locale, string> = { en: "en-US", tr: "tr-TR" };

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}, locale: Locale = "en"): Promise<T> {
  const token = process.env.TMDB_API_KEY;
  if (!token) throw new Error("TMDB_API_KEY is not set");

  const url = new URL(API_BASE + path);
  url.search = new URLSearchParams({ language: TMDB_LANGUAGE[locale], ...params }).toString();

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (res.status === 404) throw new TmdbNotFoundError(path);
  if (!res.ok) throw new Error(`TMDB request failed: ${res.status} ${path}`);
  return res.json() as Promise<T>;
}

// --- Raw TMDB response shapes (only the fields we use) ---

type RawListItem = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  original_language?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  overview?: string;
};

type RawPage = {
  page: number;
  results: RawListItem[];
  total_pages: number;
  total_results: number;
};

type RawDetails = RawListItem & {
  tagline?: string;
  genres: { id: number; name: string }[];
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  status: string;
  created_by?: { name: string }[];
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null }[];
    crew: { name: string; job: string }[];
  };
  videos?: { results: RawVideo[] };
  recommendations?: { results: RawListItem[] };
};

type RawVideo = { key: string; name: string; site: string; type: string; official: boolean };

type RawProvider = { provider_id: number; provider_name: string; logo_path: string | null; display_priority: number };

type RawService = RawProvider & { display_priorities?: Record<string, number> };

type RawRegionProviders = {
  link: string;
  flatrate?: RawProvider[];
  rent?: RawProvider[];
  buy?: RawProvider[];
};

/** A list page together with its English version (null when the site is in English). */
type Localized<T> = { raw: T; english: T | null };

// Many titles have no Turkish translation. TMDB then leaves the summary empty
// and gives the original title, which can be Japanese or Korean. So Turkish
// pages also load the English version and fill the gaps from it. Both answers
// are cached together.
async function localizedFetch<T>(path: string, params: Record<string, string>, locale: Locale): Promise<Localized<T>> {
  const english = tmdbFetch<T>(path, params);
  if (locale === "en") return { raw: await english, english: null };
  const [en, raw] = await Promise.all([english, tmdbFetch<T>(path, params, locale)]);
  return { raw, english: en };
}

async function toSummaries({ raw, english }: Localized<RawListItem[]>, typeOf: (item: RawListItem) => MediaType) {
  if (!english) return raw.map((item) => toSummary(item, typeOf(item)));
  const key = (item: RawListItem) => `${typeOf(item)}-${item.id}`;
  const byKey = new Map(english.map((item) => [key(item), item]));
  return Promise.all(
    raw.map(async (item) => {
      // TMDB orders search results a little differently per language, so a few
      // titles aren't on the English page; those are looked up one by one.
      const inEnglish =
        byKey.get(key(item)) ??
        (await tmdbFetch<RawListItem>(`/${typeOf(item)}/${item.id}`).catch(() => undefined));
      return toSummary(item, typeOf(item), inEnglish);
    }),
  );
}

// `english`: the same title in English, if the page is in another language.
function toSummary(item: RawListItem, mediaType: MediaType, english?: RawListItem): MediaSummary {
  const date = item.release_date || item.first_air_date || "";
  const localTitle = item.title ?? item.name;
  const englishTitle = (english ?? item).title ?? (english ?? item).name;
  const untranslated =
    localTitle === (item.original_title ?? item.original_name) && item.original_language !== "tr";
  const title = (english && untranslated ? englishTitle : localTitle) ?? "Untitled";
  return {
    id: item.id,
    mediaType,
    title,
    titleLang: english && !untranslated && title !== englishTitle ? "tr" : "en",
    slug: slugify(englishTitle ?? title),
    year: date ? date.slice(0, 4) : null,
    posterPath: item.poster_path ?? english?.poster_path ?? null,
    backdropPath: item.backdrop_path ?? english?.backdrop_path ?? null,
    overview: item.overview || english?.overview || "",
  };
}

// Prefer an official YouTube trailer, then any trailer, then a teaser.
function pickTrailer(videos: RawVideo[] = []): Trailer | null {
  const youtube = videos.filter((v) => v.site === "YouTube");
  const best =
    youtube.find((v) => v.type === "Trailer" && v.official) ??
    youtube.find((v) => v.type === "Trailer") ??
    youtube.find((v) => v.type === "Teaser");
  return best ? { key: best.key, name: best.name } : null;
}

function toProviders(list: RawProvider[] = []): WatchProvider[] {
  return [...list]
    .sort((a, b) => a.display_priority - b.display_priority)
    .map((p) => ({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path }));
}

function toWatchProviders(raw: RawRegionProviders | undefined): WatchProviders | null {
  if (!raw) return null;
  const providers = {
    link: raw.link,
    stream: toProviders(raw.flatrate),
    rent: toProviders(raw.rent),
    buy: toProviders(raw.buy),
  };
  const any = providers.stream.length + providers.rent.length + providers.buy.length > 0;
  return any ? providers : null;
}

function isMediaType(value: unknown): value is MediaType {
  return value === "movie" || value === "tv";
}

// --- Public API ---

// The language is an argument (not read from the route) so that these also work
// in Server Actions and the sitemap, and so it becomes part of the cache key.

export async function getTrending(locale: Locale): Promise<MediaSummary[]> {
  "use cache";
  cacheLife("hours");
  return mixedResults(await localizedFetch<RawPage>("/trending/all/week", {}, locale));
}

export async function getPopular(mediaType: MediaType, locale: Locale): Promise<MediaSummary[]> {
  "use cache";
  cacheLife("hours");
  const { raw, english } = await localizedFetch<RawPage>(`/${mediaType}/popular`, {}, locale);
  return toSummaries({ raw: raw.results, english: english?.results ?? null }, () => mediaType);
}

// Lists that mix movies and series also contain people; keep only the titles.
function mixedResults({ raw, english }: Localized<RawPage>) {
  const titles = (page: RawPage) => page.results.filter((item) => isMediaType(item.media_type));
  return toSummaries({ raw: titles(raw), english: english && titles(english) }, (item) => item.media_type as MediaType);
}

export async function searchMedia(query: string, page: number, locale: Locale): Promise<SearchResults> {
  "use cache";
  cacheLife("hours");
  const pages = await localizedFetch<RawPage>(
    "/search/multi",
    { query, page: String(page), include_adult: "false" },
    locale,
  );
  const data = pages.raw;
  return {
    results: await mixedResults(pages),
    page: data.page,
    totalPages: Math.min(data.total_pages, 500), // TMDB caps paging at 500
    totalResults: data.total_results,
  };
}

/** TMDB's genre list for movies or for series (the two lists differ). */
export async function getGenres(mediaType: MediaType, locale: Locale): Promise<Genre[]> {
  "use cache";
  cacheLife("weeks");
  type RawGenres = { genres: { id: number; name: string }[] };
  const { raw, english } = await localizedFetch<RawGenres>(`/genre/${mediaType}/list`, {}, locale);
  // The address always uses the English name: /tr/discover/movie/comedy.
  return (english ?? raw).genres.map((g) => ({
    id: g.id,
    name: raw.genres.find((local) => local.id === g.id)?.name || g.name,
    slug: slugify(g.name),
  }));
}

// Minimum vote counts keep obscure titles with a handful of 10/10 votes out of
// "Top rated", and unannounced or obscure titles out of "Newest". A platform's
// catalogue is already curated, so its "Newest" needs only a few votes: new
// originals haven't collected many yet.
const SORTS: Record<DiscoverSort, (mediaType: MediaType, filter: DiscoverFilter) => Record<string, string>> = {
  popular: () => ({ sort_by: "popularity.desc" }),
  top: (t) => ({ sort_by: "vote_average.desc", "vote_count.gte": t === "movie" ? "1000" : "300" }),
  new: (t, filter) => ({
    sort_by: t === "movie" ? "primary_release_date.desc" : "first_air_date.desc",
    "vote_count.gte": filter.platform ? "5" : "50",
  }),
};

/** What to list: titles of one genre, or titles included in a streaming
    subscription (any of its provider ids) in one country. */
export type DiscoverFilter = { genre?: number; platform?: { ids: number[]; region: string } };

/** One page (20 titles) of a genre or a platform, in the chosen order. */
export async function discoverMedia(
  mediaType: MediaType,
  filter: DiscoverFilter,
  sort: DiscoverSort,
  page: number,
  locale: Locale,
): Promise<SearchResults> {
  "use cache";
  cacheLife("hours");
  const params = {
    include_adult: "false",
    page: String(page),
    ...(filter.genre ? { with_genres: String(filter.genre) } : {}),
    // "flatrate" = included in the subscription, not rented or bought separately.
    ...(filter.platform
      ? {
          with_watch_providers: filter.platform.ids.join("|"), // "|" = any of them
          watch_region: filter.platform.region,
          with_watch_monetization_types: "flatrate",
        }
      : {}),
    ...SORTS[sort](mediaType, filter),
  };
  const { raw: data, english } = await localizedFetch<RawPage>(`/discover/${mediaType}`, params, locale);
  return {
    results: await toSummaries({ raw: data.results, english: english?.results ?? null }, () => mediaType),
    page: data.page,
    totalPages: Math.min(data.total_pages, 500), // TMDB caps paging at 500
    totalResults: data.total_results,
  };
}

/** The most awaited films of the next four months, soonest first. `day`: days since 1970. */
export async function getUpcoming(day: number, locale: Locale): Promise<(MediaSummary & { releaseDay: number })[]> {
  "use cache";
  cacheLife("days");
  const date = (d: number) => new Date(d * DAY_MS).toISOString().slice(0, 10);
  const { raw, english } = await localizedFetch<RawPage>(
    "/discover/movie",
    {
      include_adult: "false",
      sort_by: "popularity.desc",
      without_genres: "10770", // made for TV
      "primary_release_date.gte": date(day + 1),
      "primary_release_date.lte": date(day + 120),
    },
    locale,
  );
  const films = raw.results.filter((film) => film.release_date && (film.backdrop_path || film.poster_path));
  const summaries = await toSummaries({ raw: films, english: english?.results ?? null }, () => "movie");
  return summaries
    .map((film, i) => ({ ...film, releaseDay: Date.parse(films[i].release_date!) / DAY_MS }))
    .slice(0, 12)
    .sort((a, b) => a.releaseDay - b.releaseDay);
}

/** Every streaming service TMDB knows, by provider id: its logo and the countries it is listed in. */
export async function getStreamingServices() {
  "use cache";
  cacheLife("weeks");
  const lists = await Promise.all(
    (["movie", "tv"] as const).map((type) => tmdbFetch<{ results: RawService[] }>(`/watch/providers/${type}`)),
  );
  const services: Record<number, { logoPath: string | null; countries: string[] }> = {};
  for (const raw of lists.flatMap((list) => list.results)) {
    const service = (services[raw.provider_id] ??= { logoPath: raw.logo_path, countries: [] });
    service.countries = [...new Set([...service.countries, ...Object.keys(raw.display_priorities ?? {})])];
  }
  return services;
}

/** Codes of the countries TMDB has streaming data for ("LV", "TR"...). */
export async function getWatchRegions(): Promise<string[]> {
  "use cache";
  cacheLife("weeks");
  const data = await tmdbFetch<{ results: { iso_3166_1: string }[] }>("/watch/providers/regions");
  return data.results.map((r) => r.iso_3166_1);
}

/** Where one title can be watched in one country, or null if nowhere. */
export async function getWatchProviders(mediaType: MediaType, id: number, region: string) {
  "use cache";
  cacheLife("days");
  const data = await tmdbFetch<{ results: Record<string, RawRegionProviders | undefined> }>(
    `/${mediaType}/${id}/watch/providers`,
  );
  return toWatchProviders(data.results[region]);
}

/** Details for one title, or null if TMDB doesn't know the id. */
export async function findDetails(mediaType: MediaType, id: number, locale: Locale): Promise<MediaDetails | null> {
  "use cache";
  cacheLife("days");
  let raw: RawDetails;
  let english: RawDetails | null;
  try {
    // One request (per language) for everything the details page shows.
    ({ raw, english } = await localizedFetch<RawDetails>(
      `/${mediaType}/${id}`,
      { append_to_response: "credits,videos,recommendations" },
      locale,
    ));
  } catch (error) {
    if (error instanceof TmdbNotFoundError) return null;
    throw error;
  }

  const creators =
    mediaType === "movie"
      ? (raw.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name)
      : (raw.created_by ?? []).map((c) => c.name);

  const typeOf = (item: RawListItem) => (isMediaType(item.media_type) ? item.media_type : mediaType);
  const recommendations = (details: RawDetails) =>
    (details.recommendations?.results ?? []).filter((item) => item.poster_path).slice(0, 18);

  return {
    ...toSummary(raw, mediaType, english ?? undefined),
    overviewLang: english && raw.overview ? locale : "en",
    tagline: raw.tagline || null,
    genres: raw.genres.map((g) => ({
      name: g.name,
      slug: slugify(english?.genres.find((en) => en.id === g.id)?.name ?? g.name),
    })),
    runtime: raw.runtime ?? raw.episode_run_time?.[0] ?? null,
    seasons: raw.number_of_seasons ?? null,
    status: raw.status,
    creators,
    cast: (raw.credits?.cast ?? []).slice(0, 12).map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      profilePath: c.profile_path,
    })),
    releaseDate: raw.release_date || raw.first_air_date || null,
    // Few titles have a Turkish trailer.
    trailer: pickTrailer(raw.videos?.results) ?? pickTrailer(english?.videos?.results),
    recommendations: await toSummaries(
      { raw: recommendations(raw), english: english && (english.recommendations?.results ?? []) },
      typeOf,
    ),
  };
}

/** Details for one title; renders the 404 page if TMDB doesn't know the id. */
export async function getDetails(mediaType: MediaType, id: number, locale: Locale): Promise<MediaDetails> {
  const details = await findDetails(mediaType, id, locale);
  if (!details) notFound();
  return details;
}

/** Only the name and poster of one title in Turkish; null if it has no Turkish name. */
async function getTurkishCard(mediaType: MediaType, id: number) {
  "use cache";
  cacheLife("weeks");
  const raw = await tmdbFetch<RawListItem>(`/${mediaType}/${id}`, {}, "tr");
  const title = raw.title ?? raw.name;
  const untranslated = title === (raw.original_title ?? raw.original_name) && raw.original_language !== "tr";
  return title && !untranslated ? { title, posterPath: raw.poster_path } : null;
}

const CARDS_AT_ONCE = 20; // TMDB allows about 40 requests per second

/**
 * Titles saved in our database (always in English) in the language of the page.
 * If TMDB can't be reached, a title simply keeps its English name.
 */
export async function localizeSaved(items: MediaSummary[], locale: Locale): Promise<MediaSummary[]> {
  if (locale === "en") return items;
  const result: MediaSummary[] = [];
  for (let i = 0; i < items.length; i += CARDS_AT_ONCE) {
    const batch = items.slice(i, i + CARDS_AT_ONCE).map(async (item): Promise<MediaSummary> => {
      const card = await getTurkishCard(item.mediaType, item.id).catch(() => null);
      if (!card || card.title === item.title) return item;
      return { ...item, title: card.title, titleLang: "tr", posterPath: card.posterPath ?? item.posterPath };
    });
    result.push(...(await Promise.all(batch)));
  }
  return result;
}
