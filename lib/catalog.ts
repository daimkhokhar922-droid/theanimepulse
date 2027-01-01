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
  score?: string | number;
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
const MAX_RECOMMENDATIONS = 50;
const MIN_RECOMMENDATIONS = 20;

const SERIES_KDRAMA_GROUP = new Set<Show["type"]>(["series", "kdrama"]);

const FRANCHISE_GROUPS: string[][] = [
  [
    "avengers",
    "iron man",
    "black panther",
    "captain america",
    "thor",
    "hulk",
    "doctor strange",
    "guardians of the galaxy",
    "ant-man",
    "black widow",
    "shang-chi",
    "eternals",
    "marvel",
    "mcu",
    "civil war",
    "infinity war",
    "endgame",
    "age of ultron",
    "ragnarok",
    "winter soldier",
    "wakanda forever",
  ],
  ["spider-man", "spiderman", "into the spider-verse", "across the spider-verse", "no way home"],
  ["deadpool", "wolverine", "x-men", "logan"],
  ["john wick"],
  ["fast and furious", "fast & furious", "fast x", "hobbs & shaw"],
  ["kung fu panda"],
  ["how to train your dragon"],
  ["toy story"],
  ["despicable me", "minions"],
  ["jujutsu kaisen"],
  ["demon slayer", "kimetsu no yaiba"],
  ["attack on titan", "shingeki no kyojin"],
  ["naruto", "boruto"],
  ["dragon ball"],
  ["my hero academia", "boku no hero academia"],
];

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

function normalizeScore(rawScore?: string | number): string | undefined {
  if (rawScore === undefined || rawScore === null) return undefined;
  const trimmed = String(rawScore).trim();
  return trimmed.length > 0 ? trimmed : undefined;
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

    // Reject placeholders and malformed/non-web URLs so unavailable episodes are
    // not treated as playable or included in the public watch-page sitemap.
    let isHttpUrl = false;
    try {
      const parsedUrl = new URL(trimmedUrl);
      isHttpUrl = parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
    } catch {
      isHttpUrl = false;
    }

    if (!isHttpUrl || !ALLOWED_STREAM_TYPES.has(normalizedType)) {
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
    score: normalizeScore(upload.score) ?? "N/A",
    genres: upload.genres ?? (upload.genre ? [upload.genre] : []),
    bannerImage: upload.bannerImage ?? upload.backdrop ?? upload.Backdrop ?? posterImage,
    posterImage,
    description: upload.description,
    seasons: normalizedSeasons,
    status: normalizeStatus(upload.status),
    featured: Boolean(upload.featured),
    subtitles: resolvedSubtitles,
  };
}

const uploadedShows = (Array.isArray(showsData) ? showsData : [showsData]) as UploadedShow[];

const usedShowIds = new Set<string>();
const usedShowSlugs = new Set<string>();

export const shows: Show[] = uploadedShows.map((upload) => {
  const show = toShow(upload);
  let id = show.id;
  let slug = show.slug;
  let suffix = 2;

  while (usedShowIds.has(id) || usedShowSlugs.has(slug)) {
    id = `${show.id}-${suffix}`;
    slug = `${show.slug}-${suffix}`;
    suffix += 1;
  }

  usedShowIds.add(id);
  usedShowSlugs.add(slug);
  return id === show.id && slug === show.slug ? show : { ...show, id, slug };
});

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

function isSameCategoryGroup(a: Show["type"], b: Show["type"]): boolean {
  if (a === b) return true;
  if (SERIES_KDRAMA_GROUP.has(a) && SERIES_KDRAMA_GROUP.has(b)) return true;
  return false;
}

function normalizeFranchiseText(title: string): string {
  return title
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\b(hindi|dubbed|eng|english|sub|subbed|dual audio|cam|hd|4k|part|vol|volume|season|s\d+|ep\d+)\b/g, " ")
    .replace(/\b([ivx]+|\d+)\b/g, " ")
    .replace(/[^a-z0-9\s-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getFranchiseScore(currentShow: Show, candidate: Show): number {
  const currentBase = normalizeFranchiseText(currentShow.title);
  const candidateBase = normalizeFranchiseText(candidate.title);
  let score = 0;

  if (currentBase && candidateBase) {
    if (currentBase === candidateBase) score += 20;
    else if (currentBase.includes(candidateBase) || candidateBase.includes(currentBase)) {
      score += 14;
    }
  }

  const currentHaystack = `${currentShow.title} ${currentShow.slug}`.toLowerCase();
  const candidateHaystack = `${candidate.title} ${candidate.slug}`.toLowerCase();

  for (const group of FRANCHISE_GROUPS) {
    const currentHit = group.some((token) => currentHaystack.includes(token));
    const candidateHit = group.some((token) => candidateHaystack.includes(token));
    if (currentHit && candidateHit) {
      score += 12;
      break;
    }
  }

  return score;
}

export function getRecommendedShows(currentShow: Show, limit = MAX_RECOMMENDATIONS): Show[] {
  const targetLimit = Math.min(Math.max(limit, MIN_RECOMMENDATIONS), MAX_RECOMMENDATIONS);
  const seenIds = new Set<string>([currentShow.id, currentShow.slug]);

  const currentGenres = new Set(
    (currentShow.genres ?? []).map((g) => String(g).trim().toLowerCase()).filter(Boolean),
  );
  const currentLang = (currentShow.language ?? "").trim().toLowerCase();

  const matchingGenreCount = (candidate: Show) => {
    if (currentGenres.size === 0) return 0;
    let count = 0;
    for (const g of candidate.genres ?? []) {
      if (currentGenres.has(String(g).trim().toLowerCase())) {
        count += 1;
      }
    }
    return count;
  };

  const sortByPriority = (items: Show[]) =>
    [...items].sort((a, b) => {
      const franchiseDiff = getFranchiseScore(currentShow, b) - getFranchiseScore(currentShow, a);
      if (franchiseDiff !== 0) return franchiseDiff;

      const genreDiff = matchingGenreCount(b) - matchingGenreCount(a);
      if (genreDiff !== 0) return genreDiff;

      const sameTypeDiff =
        Number(b.type === currentShow.type) - Number(a.type === currentShow.type);
      if (sameTypeDiff !== 0) return sameTypeDiff;

      const langDiff =
        Number(Boolean(currentLang && (b.language ?? "").trim().toLowerCase() === currentLang)) -
        Number(Boolean(currentLang && (a.language ?? "").trim().toLowerCase() === currentLang));
      if (langDiff !== 0) return langDiff;

      const featuredDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      if (featuredDiff !== 0) return featuredDiff;

      return (b.year || 0) - (a.year || 0);
    });

  const results: Show[] = [];
  const pushUnique = (items: Show[]) => {
    for (const item of items) {
      if (results.length >= targetLimit) break;
      if (seenIds.has(item.id) || seenIds.has(item.slug)) continue;
      results.push(item);
      seenIds.add(item.id);
      seenIds.add(item.slug);
    }
  };

  pushUnique(
    sortByPriority(
      shows.filter((candidate) => getFranchiseScore(currentShow, candidate) > 0),
    ),
  );

  pushUnique(
    sortByPriority(
      shows.filter(
        (candidate) =>
          isSameCategoryGroup(currentShow.type, candidate.type) &&
          matchingGenreCount(candidate) > 0,
      ),
    ),
  );

  pushUnique(
    sortByPriority(
      shows.filter((candidate) => isSameCategoryGroup(currentShow.type, candidate.type)),
    ),
  );

  pushUnique(sortByPriority(shows));

  return results;
}