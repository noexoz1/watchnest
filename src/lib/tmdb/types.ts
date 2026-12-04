// Shapes used by the UI. TMDB's raw responses are mapped into these in
// tmdb.ts so movies and TV series can be rendered by the same components.

export type MediaType = "movie" | "tv";

export type MediaSummary = {
  id: number;
  mediaType: MediaType;
  title: string;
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

export type MediaDetails = MediaSummary & {
  tagline: string | null;
  genres: string[];
  /** Movie runtime in minutes, or episode runtime for TV. */
  runtime: number | null;
  /** TV only. */
  seasons: number | null;
  status: string;
  /** Director(s) for movies, creator(s) for TV. */
  creators: string[];
  cast: CastMember[];
  releaseDate: string | null;
};

export type SearchResults = {
  results: MediaSummary[];
  page: number;
  totalPages: number;
  totalResults: number;
};
