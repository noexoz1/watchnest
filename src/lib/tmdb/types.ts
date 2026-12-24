// Shapes used by the UI. TMDB's raw responses are mapped into these in
// tmdb.ts so movies and TV series can be rendered by the same components.

import type { Locale } from "@/lib/i18n/config";

export type MediaType = "movie" | "tv";

export type MediaSummary = {
  id: number;
  mediaType: MediaType;
  title: string;
  /** Language of `title`: titles without a translation keep their English name. */
  titleLang: Locale;
  /** Title part of the address, from the English title so it is the same in every language. */
  slug: string;
  year: string | null;
  posterPath: string | null;
  /** Wide 16:9 image, used by the home page hero. */
  backdropPath: string | null;
  overview: string;
  voteAverage: number;
};

export type CastMember = {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
};

export type Trailer = {
  /** YouTube video id. */
  key: string;
  name: string;
};

export type WatchProvider = {
  id: number;
  name: string;
  logoPath: string | null;
};

/** Where a title can be watched in one country. Data from JustWatch via TMDB. */
export type WatchProviders = {
  region: string;
  /** TMDB's watch page for the title, which links on to each service. */
  link: string;
  stream: WatchProvider[];
  rent: WatchProvider[];
  buy: WatchProvider[];
};

export type MediaDetails = MediaSummary & {
  tagline: string | null;
  genres: Pick<Genre, "name" | "slug">[];
  /** Language of `overview`; English when there is no translation. */
  overviewLang: Locale;
  /** Movie runtime in minutes, or episode runtime for TV. */
  runtime: number | null;
  /** TV only. */
  seasons: number | null;
  status: string;
  /** Director(s) for movies, creator(s) for TV. */
  creators: string[];
  cast: CastMember[];
  releaseDate: string | null;
  trailer: Trailer | null;
  recommendations: MediaSummary[];
  watchProviders: WatchProviders | null;
};

export type SearchResults = {
  results: MediaSummary[];
  page: number;
  totalPages: number;
  totalResults: number;
};

export type Genre = {
  id: number;
  name: string;
  /** URL segment, e.g. "science-fiction" in /discover/movie/science-fiction. */
  slug: string;
};

/** Orderings offered on the genre pages. */
export type DiscoverSort = "popular" | "top" | "new";
