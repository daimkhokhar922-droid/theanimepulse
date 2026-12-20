import showsData from "@/data/shows.json";
import type { Episode, Show, ShowStatus, StreamSource } from "@/types/show";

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
  status?: ShowStatus | string;
  featured?: boolean;
  subtitles?: string[];
  tmdbUrl?: string;
}

export interface WatchRouteEntry {
  slug: string;
  path: string;
  title: string;
  showTitle: string;
  type: Show["type"];
  language: string;
  year: number;
  seasonNumber: number;
  episodeNumber: number;
  hasStreams: boolean;
}

const ALLOWED_STREAM_TYPES = new Set(["mp4", "hls", "iframe", "embed"]);
const ALLOWED_STATUSES = new Set<ShowStatus>([
  "Completed",
  "Ongoing",
  "Released",
  "Upcoming",
]);
const MAX_HERO_BACKDROPS = 10;

function toSlugPart(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getShowType(kind = ""): Show["type"] {
  const normalized = kind.toLowerCase();
  if (normalized.includes("anime")) return "anime";
  if (normalized.includes("k-drama") || normalized.includes("kdrama")) return "kdrama";
  if (
    normalized.includes("cartoon") ||
    normalized.includes("kids") ||
    normalized.includes("child")
  ) {
    return "cartoon";
  }
  if (normalized.includes("movie")) return "movie";
  return "series";
}

function normalizeStatus(rawStatus?: string): ShowStatus | undefined {
  if (!rawStatus) return undefined;
  const formatted =
    rawStatus.trim().charAt(0).toUpperCase() + rawStatus.trim().slice(1).toLowerCase();
  return ALLOWED_STATUSES.has(formatted as ShowStatus)
    ? (formatted as ShowStatus)
    : undefined;
}

function normalizeSubtitleLabels(
  uploadSubtitles?: string[],
  episodeSubtitles?: UploadedEpisode["subtitles"],
): string[] | undefined {
  if (Array.isArray(uploadSubtitles) && uploadSubtitles.length > 0) {
    return uploadSubtitles.map((s) => String(s).trim()).filter(Boolean);
  }
  if (Array.isArray(episodeSubtitles) && episodeSubtitles.length > 0) {
    const labels = Array.from(
      new Set(
        episodeSubtitles
          .map((track) => (track.label || track.language || "").trim())
          .filter(Boolean),
      ),
    );
    return labels.length > 0 ? labels : undefined;
  }
  return undefined;
}

function normalizeStreams(rawStreams: UploadedStream[] = []): StreamSource[] {
  return rawStreams.flatMap((stream): StreamSource[] => {
    const trimmedUrl = typeof stream.url === "string" ? stream.url.trim() : "";
    const normalizedType =
      typeof stream.type === "string" ? stream.type.trim().toLowerCase() : "";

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
  const resolvedSlug = toSlugPart(upload.slug || upload.id || upload.title);

  const normalizedSeasons = (Array.isArray(upload.seasons) ? upload.seasons : []).map(
    (season, seasonIdx) => {
      const seasonNum = season.seasonNumber ?? season.number ?? seasonIdx + 1;
      return {
        seasonNumber: seasonNum,
        title: season.title ?? `Season ${seasonNum}`,
        episodes: (Array.isArray(season.episodes) ? season.episodes : []).map(
          (episode, epIdx): Episode => {
            const epNum = episode.episodeNumber ?? episode.number ?? epIdx + 1;
            return {
              ...episode,
              episodeNumber: epNum,
              title: episode.title ?? episode.description ?? `Episode ${epNum}`,
              duration: episode.duration ?? "",
              thumbnail: episode.thumbnail ?? posterImage,
              introStart: episode.introStart,
              introEnd: episode.introEnd,
              subtitles: episode.subtitles,
              streams: normalizeStreams(episode.streams),
            };
          },
        ),
      };
    },
  );

  const firstEpisodeSubs = normalizedSeasons[0]?.episodes[0]?.subtitles;
  const resolvedSubtitles = normalizeSubtitleLabels(upload.subtitles, firstEpisodeSubs);

  return {
    id: upload.id,
    slug: resolvedSlug || upload.id,
    title: upload.title.trim(),
    type: getShowType(upload.kind),
    language:
      upload.language ?? (/hindi dubbed/i.test(upload.title) ? "Hindi Dubbed" : "Original audio"),
    year,
    rating: upload.rating,
    genres: upload.genres ?? (upload.genre ? [upload.genre] : []),
    bannerImage: upload.bannerImage ?? upload.backdrop ?? upload.Backdrop ?? posterImage,
    posterImage,
    description: upload.description,
    seasons: normalizedSeasons,
    tmdbUrl: upload.tmdbUrl,
    status: normalizeStatus(upload.status),
    featured: Boolean(upload.featured),
    subtitles: resolvedSubtitles,
  };
}

const uploadedShows = (Array.isArray(showsData) ? showsData : [showsData]) as UploadedShow[];

export const shows: Show[] = uploadedShows.map(toShow);

export function getShowBySlug(slug: string): Show | undefined {
  const normalizedTarget = toSlugPart(slug);
  return shows.find((show) => show.slug === slug || show.slug === normalizedTarget);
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

export function hasAnyStream(show: Show): boolean {
  return show.seasons.some((season) =>
    season.episodes.some((episode) => episode.streams.length > 0),
  );
}

export function getPlayableShows(): Show[] {
  return shows.filter(hasAnyStream);
}

export function getHeroBackdrops(limit = MAX_HERO_BACKDROPS): string[] {
  const seen = new Set<string>();
  const backdrops: string[] = [];

  const prioritized = [...shows]
    .reverse()
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

  for (const show of prioritized) {
    const backdrop = (show.bannerImage || show.posterImage || "").trim();
    if (!backdrop || seen.has(backdrop)) continue;

    seen.add(backdrop);
    backdrops.push(backdrop);

    if (backdrops.length >= limit) break;
  }

  return backdrops;
}

export function getWatchUrl(
  show: Show,
  seasonNumber = 1,
  episodeNumber = 1,
): string {
  if (show.type === "movie" && seasonNumber === 1 && episodeNumber === 1) {
    return `/watch/${show.slug}`;
  }
  return `/watch/${show.slug}?season=${seasonNumber}&episode=${episodeNumber}`;
}

export function getAllWatchRoutes(onlyPlayable = true): WatchRouteEntry[] {
  const routes: WatchRouteEntry[] = [];

  for (const show of shows) {
    for (const season of show.seasons) {
      for (const episode of season.episodes) {
        const hasStreams = episode.streams.length > 0;
        if (onlyPlayable && !hasStreams) continue;

        routes.push({
          slug: show.slug,
          path: getWatchUrl(show, season.seasonNumber, episode.episodeNumber),
          title: show.type === "movie" ? show.title : `${show.title} - ${episode.title}`,
          showTitle: show.title,
          type: show.type,
          language: show.language,
          year: show.year,
          seasonNumber: season.seasonNumber,
          episodeNumber: episode.episodeNumber,
          hasStreams,
        });
      }
    }
  }

  return routes;
}

export function getRecommendedShows(currentShow: Show, limit = 8): Show[] {
  const currentGenres = new Set(
    (currentShow.genres ?? []).map((g) => String(g).trim().toLowerCase()).filter(Boolean),
  );
  const currentLang = (currentShow.language ?? "").trim().toLowerCase();

  return shows
    .filter((candidate) => candidate.id !== currentShow.id && candidate.slug !== currentShow.slug)
    .map((candidate) => {
      let score = 0;

      if (candidate.type === currentShow.type) score += 5;

      for (const genre of candidate.genres ?? []) {
        if (currentGenres.has(String(genre).trim().toLowerCase())) {
          score += 3;
        }
      }

      if (currentLang && (candidate.language ?? "").trim().toLowerCase() === currentLang) {
        score += 2;
      }

      if (candidate.featured) score += 1;

      return { show: candidate, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.show);
}