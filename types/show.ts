export type ShowType = "anime" | "kdrama" | "cartoon" | "movie" | "series";

export type ShowStatus = "Completed" | "Ongoing" | "Released" | "Upcoming";

export type StreamType = "mp4" | "hls" | "iframe" | "embed";

export interface StreamSource {
  serverName: string;
  type: StreamType;
  url: string;
}

export interface SubtitleTrack {
  label: string;
  language: string;
  url: string;
}

export interface Episode {
  episodeNumber?: number;
  number?: number;
  title: string;
  duration: string;
  thumbnail?: string;
  streams: StreamSource[];
  introStart?: number;
  introEnd?: number;
  subtitles?: SubtitleTrack[];
}

export interface Season {
  seasonNumber?: number;
  number?: number;
  title: string;
  episodes: Episode[];
}

export interface Show {
  id: string;
  slug?: string;
  title: string;
  type?: ShowType;
  kind?: string;
  language: string;
  year: number;
  rating: string;
  genres: string[];
  status?: ShowStatus;
  featured?: boolean;
  subtitles?: string[];
  bannerImage?: string;
  Backdrop?: string;
  posterImage?: string;
  poster?: string;
  Poster?: string;
  description: string;
  seasons: Season[];
  tmdbUrl?: string;
}

export interface HomeCatalog {
  trending: Show[];
  anime: Show[];
  kdramas: Show[];
  cartoons: Show[];
  movies: Show[];
}