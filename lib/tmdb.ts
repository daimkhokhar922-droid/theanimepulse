import "server-only";
import type { HomeCatalog, Show, ShowType } from "@/types/show";

const apiBaseUrl = "https://api.themoviedb.org/3";
const imageBaseUrl = "https://image.tmdb.org/t/p";

interface TmdbResult {
  id: number;
  media_type?: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  original_language?: string;
  vote_average?: number;
}

interface TmdbList {
  results: TmdbResult[];
}

interface TmdbGenres {
  genres: Array<{ id: number; name: string }>;
}

async function fetchTmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) throw new Error("TMDB_API_KEY is not configured.");

  const url = new URL(`${apiBaseUrl}${path}`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("language", "en-US");
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);

  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) throw new Error("TMDB request failed.");
  return response.json() as Promise<T>;
}

function languageName(code: string | undefined): string {
  const names: Record<string, string> = { en: "English Original", ja: "Japanese Original", ko: "Korean Original" };
  return code ? names[code] ?? `${code.toUpperCase()} Original` : "Original audio";
}

function toShow(
  result: TmdbResult,
  mediaType: "movie" | "tv",
  type: ShowType,
  genres: Map<number, string>,
): Show {
  const title = result.title ?? result.name ?? "Untitled";
  const titleSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const titlePath = mediaType === "movie" ? "movie" : "tv";
  const year = Number((result.release_date ?? result.first_air_date ?? "").slice(0, 4)) || 0;
  const image = (path: string | null | undefined, size: string) =>
    path ? `${imageBaseUrl}/${size}${path}` : "https://placehold.co/500x750/111820/ffffff?text=No+Artwork";

  return {
    id: `tmdb-${mediaType}-${result.id}`,
    slug: `tmdb-${mediaType}-${result.id}-${titleSlug}`,
    title,
    type,
    language: languageName(result.original_language),
    year,
    rating: result.vote_average ? `${result.vote_average.toFixed(1)}/10` : "NR",
    genres: (result.genre_ids ?? []).map((id) => genres.get(id)).filter((genre): genre is string => Boolean(genre)),
    bannerImage: image(result.backdrop_path ?? result.poster_path, "w1280"),
    posterImage: image(result.poster_path ?? result.backdrop_path, "w500"),
    description: result.overview || "No description is available yet.",
    seasons: [],
    tmdbUrl: `https://www.themoviedb.org/${titlePath}/${result.id}`,
  };
}

export async function getTmdbHomeCatalog(): Promise<HomeCatalog | null> {
  if (!process.env.TMDB_API_KEY) return null;

  try {
    const [trendingResult, animeResult, kdramaResult, moviesResult, tvGenres, movieGenres] = await Promise.all([
      fetchTmdb<TmdbList>("/trending/all/week"),
      fetchTmdb<TmdbList>("/discover/tv", { with_genres: "16", with_origin_country: "JP", sort_by: "popularity.desc" }),
      fetchTmdb<TmdbList>("/discover/tv", { with_origin_country: "KR", sort_by: "popularity.desc" }),
      fetchTmdb<TmdbList>("/discover/movie", { sort_by: "popularity.desc" }),
      fetchTmdb<TmdbGenres>("/genre/tv/list"),
      fetchTmdb<TmdbGenres>("/genre/movie/list"),
    ]);
    const genres = new Map([...movieGenres.genres, ...tvGenres.genres].map(({ id, name }) => [id, name]));

    return {
      trending: trendingResult.results.flatMap((result) => {
        if (result.media_type !== "movie" && result.media_type !== "tv") return [];
        return [toShow(result, result.media_type, result.media_type === "movie" ? "movie" : "series", genres)];
      }),
      anime: animeResult.results.map((result) => toShow(result, "tv", "anime", genres)),
      kdramas: kdramaResult.results.map((result) => toShow(result, "tv", "kdrama", genres)),
      movies: moviesResult.results.map((result) => toShow(result, "movie", "movie", genres)),
      cartoons: [],
    };
  } catch {
    return null;
  }
}