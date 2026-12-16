export type ShowType =
  | "anime"
  | "animation"
  | "kdrama"
  | "cartoon"
  | "movie"
  | "series";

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
  episodeNumber: number;
  title: string;
  duration: string;
  thumbnail: string;
  streams: StreamSource[];
  introStart?: number;
  introEnd?: number;
  subtitles?: SubtitleTrack[];
}

export interface Season {
  seasonNumber: number;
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

export interface HomeCatalog {
  trending: Show[];
  anime: Show[];
  animation?: Show[];
  kdramas: Show[];
  cartoons: Show[];
  movies: Show[];
}