import showsData from "@/data/shows.json";
import type { Episode, Show, StreamSource } from "@/types/show";

interface UploadedStream {
  name?: string;
  serverName?: string;
  url?: string;
  type?: string;
}

interface UploadedEpisode {
  number?: number;
  episodeNumber?: number;
  title?: string;
  description?: string;
  duration?: string;
  thumbnail?: string;
  introStart?: number;
  introEnd?: number;
  subtitles?: Array<{ label: string; language: string; url: string }>;
  streams?: UploadedStream[];
}

interface UploadedSeason {
  number?: number;
  seasonNumber?: number;
  title?: string;
  episodes?: UploadedEpisode[];
}

interface UploadedShow {
  id: string;
  slug?: string;
  title: string;
  kind?: string;
  genre?: string;
  genres?: string[];
  language?: string;
  year: number | string;
  rating: string;
  description: string;
  backdrop?: string;
  poster?: string;
  Backdrop?: string;
  Poster?: string;
  bannerImage?: string;
  posterImage?: string;
  seasons?: UploadedSeason[];
}

const ALLOWED_STREAM_TYPES = new Set(["mp4", "hls", "iframe", "embed"]);

function getShowType(kind = ""): Show["type"] {
  const normalized = kind.toLowerCase();
  if (normalized.includes("anime")) return "anime";
  if (normalized.includes("k-drama") || normalized.includes("kdrama")) return "kdrama";
  if (normalized.includes("cartoon") || normalized.includes("kids") || normalized.includes("child")) return "cartoon";
  if (normalized.includes("movie")) return "movie";
  return "series";
}

function normalizeStreams(rawStreams: UploadedStream[] = []): StreamSource[] {
  return rawStreams.flatMap((stream): StreamSource[] => {
    const trimmedUrl = typeof stream.url === "string" ? stream.url.trim() : "";
    const normalizedType = typeof stream.type === "string" ? stream.type.trim().toLowerCase() : "";

    if (!trimmedUrl || !ALLOWED_STREAM_TYPES.has(normalizedType)) {
      return [];
    }

    return [
      {
        serverName: stream.serverName ?? stream.name ?? "Server",
        type: normalizedType as StreamSource["type"],
        url: trimmedUrl,
      },
    ];
  });
}

function toShow(upload: UploadedShow): Show {
  const year =
    typeof upload.year === "number"
      ? upload.year
      : Number(String(upload.year ?? "").match(/\d{4}/)?.[0]) || 0;
  const posterImage = upload.posterImage ?? upload.poster ?? upload.Poster ?? "";

  return {
    id: upload.id,
    slug: upload.slug ?? upload.id,
    title: upload.title,
    type: getShowType(upload.kind),
    language: upload.language ?? (/hindi dubbed/i.test(upload.title) ? "Hindi Dubbed" : "Original audio"),
    year,
    rating: upload.rating,
    genres: upload.genres ?? (upload.genre ? [upload.genre] : []),
    bannerImage: upload.bannerImage ?? upload.backdrop ?? upload.Backdrop ?? posterImage,
    posterImage,
    description: upload.description,
    seasons: (Array.isArray(upload.seasons) ? upload.seasons : []).map((season, seasonIdx) => {
      const seasonNum = season.seasonNumber ?? season.number ?? seasonIdx + 1;
      return {
        seasonNumber: seasonNum,
        title: season.title ?? `Season ${seasonNum}`,
        episodes: (Array.isArray(season.episodes) ? season.episodes : []).map((episode, epIdx): Episode => {
          const epNum = episode.episodeNumber ?? episode.number ?? epIdx + 1;
          return {
            ...episode,
            episodeNumber: epNum,
            title: episode.description ?? episode.title ?? `Episode ${epNum}`,
            duration: episode.duration ?? "",
            thumbnail: episode.thumbnail ?? posterImage,
            introStart: episode.introStart,
            introEnd: episode.introEnd,
            subtitles: episode.subtitles,
            streams: normalizeStreams(episode.streams),
          };
        }),
      };
    }),
  };
}

const uploadedShows = (Array.isArray(showsData) ? showsData : [showsData]) as UploadedShow[];

export const shows: Show[] = uploadedShows.map(toShow);

export function getShowBySlug(slug: string): Show | undefined {
  return shows.find((show) => show.slug === slug);
}

export function getEpisode(
  show: Show,
  seasonNumber: number,
  episodeNumber: number,
): Episode | undefined {
  return show.seasons
    .find((season) => season.seasonNumber === seasonNumber)
    ?.episodes.find((episode) => episode.episodeNumber === episodeNumber);
}