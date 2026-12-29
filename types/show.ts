export type ShowType = "movie" | "series" | "anime" | "kdrama" | "cartoon";

export type ShowStatus = "Completed" | "Ongoing" | "Released" | "Upcoming";

export interface StreamSource {
  serverName: string;
  type: "mp4" | "hls" | "iframe" | "embed";
  url: string;
}

export interface SubtitleTrack {
  label: string;
  language: string;
  url: string;
}

export interface Episode {
  episodeNumber: number;
  number?: number;
  title: string;
  description?: string;
  duration?: string;
  thumbnail?: string;
  introStart?: number;
  introEnd?: number;
  subtitles?: SubtitleTrack[];
  streams: StreamSource[];
}

export interface Season {
  seasonNumber: number;
  number?: number;
  title: string;
  episodes: Episode[];
}

export interface Show {
  id: string;
  slug: string;
  title: string;
  type: ShowType;
  language: string;
  year: number;
  rating: string;
  score?: string;
  genres: string[];
  bannerImage: string;
  posterImage: string;
  description: string;
  seasons: Season[];
  tmdbUrl?: string;
  status?: ShowStatus;
  featured?: boolean;
  subtitles?: string[];
}

export interface HomeCatalogRow {
  id?: string;
  title: string;
  items: Show[];
}

export interface HomeCatalog {
  featured?: Show[];
  trending?: Show[];
  movies?: Show[];
  series?: Show[];
  anime?: Show[];
  kdramas?: Show[];
  cartoons?: Show[];
  rows?: HomeCatalogRow[];
  [key: string]: unknown;
}