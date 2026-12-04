import "server-only";

import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import type { MediaDetails, MediaSummary, MediaType, SearchResults } from "./types";

// All TMDB calls happen on the server: the access token never reaches the
// browser, and responses are cached so repeat visits don't hit the API again.
const API_BASE = "https://api.themoviedb.org/3";

class TmdbNotFoundError extends Error {}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const token = process.env.TMDB_API_KEY;
  if (!token) throw new Error("TMDB_API_KEY is not set");

  const url = new URL(API_BASE + path);
  url.search = new URLSearchParams({ language: "en-US", ...params }).toString();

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
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  overview?: string;
  vote_average?: number;
};

type RawPage = {
  page: number;
  results: RawListItem[];
  total_pages: number;
  total_results: number;
};

type RawDetails = RawListItem & {
  tagline?: string;
  genres: { name: string }[];
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  status: string;
  created_by?: { name: string }[];
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null }[];
    crew: { name: string; job: string }[];
  };
};

function toSummary(item: RawListItem, mediaType: MediaType): MediaSummary {
  const date = item.release_date || item.first_air_date || "";
  return {
    id: item.id,
    mediaType,
    title: item.title ?? item.name ?? "Untitled",
    year: date ? date.slice(0, 4) : null,
    posterPath: item.poster_path,
    backdropPath: item.backdrop_path ?? null,
    overview: item.overview ?? "",
    voteAverage: Math.round((item.vote_average ?? 0) * 10) / 10,
  };
}

function isMediaType(value: unknown): value is MediaType {
  return value === "movie" || value === "tv";
}

// --- Public API ---

export async function getTrending(): Promise<MediaSummary[]> {
  "use cache";
  cacheLife("hours");
  const data = await tmdbFetch<RawPage>("/trending/all/week");
  return data.results
    .filter((item) => isMediaType(item.media_type))
    .map((item) => toSummary(item, item.media_type as MediaType));
}

export async function getPopular(mediaType: MediaType): Promise<MediaSummary[]> {
  "use cache";
  cacheLife("hours");
  const data = await tmdbFetch<RawPage>(`/${mediaType}/popular`);
  return data.results.map((item) => toSummary(item, mediaType));
}

export async function searchMedia(query: string, page = 1): Promise<SearchResults> {
  "use cache";
  cacheLife("hours");
  const data = await tmdbFetch<RawPage>("/search/multi", {
    query,
    page: String(page),
    include_adult: "false",
  });
  return {
    // /search/multi also returns people; keep only movies and series.
    results: data.results
      .filter((item) => isMediaType(item.media_type))
      .map((item) => toSummary(item, item.media_type as MediaType)),
    page: data.page,
    totalPages: Math.min(data.total_pages, 500), // TMDB caps paging at 500
    totalResults: data.total_results,
  };
}

/** Details for one title, or null if TMDB doesn't know the id. */
export async function findDetails(mediaType: MediaType, id: number): Promise<MediaDetails | null> {
  "use cache";
  cacheLife("days");
  let raw: RawDetails;
  try {
    raw = await tmdbFetch<RawDetails>(`/${mediaType}/${id}`, { append_to_response: "credits" });
  } catch (error) {
    if (error instanceof TmdbNotFoundError) return null;
    throw error;
  }

  const creators =
    mediaType === "movie"
      ? (raw.credits?.crew ?? []).filter((c) => c.job === "Director").map((c) => c.name)
      : (raw.created_by ?? []).map((c) => c.name);

  return {
    ...toSummary(raw, mediaType),
    backdropPath: raw.backdrop_path ?? null,
    tagline: raw.tagline || null,
    genres: raw.genres.map((g) => g.name),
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
  };
}

/** Details for one title; renders the 404 page if TMDB doesn't know the id. */
export async function getDetails(mediaType: MediaType, id: number): Promise<MediaDetails> {
  const details = await findDetails(mediaType, id);
  if (!details) notFound();
  return details;
}
