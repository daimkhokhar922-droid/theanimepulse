"use client";

import {
  ArrowRight,
  BookmarkCheck,
  Clapperboard,
  Compass,
  Info,
  Play,
  RotateCw,
  Tv,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import type { Show } from "@/types/show";

interface HomeSectionsProps {
  shows: Show[];
}

const categories = [
  { type: "anime", label: "Anime", note: "Top anime series", icon: Compass },
  { type: "kdrama", label: "K-Dramas", note: "Popular shows", icon: Tv },
  { type: "movie", label: "Movies", note: "Feature films", icon: Clapperboard },
  { type: "cartoon", label: "Cartoons", note: "Animated stories", icon: Play },
];

export function CategoryShortcuts({ shows }: HomeSectionsProps) {
  return (
    <nav aria-label="Browse categories" className="category-shortcuts">
      {categories.map(({ type, label, note, icon: Icon }) => {
        const featured = shows.find((show) => show.type === type && show.posterImage);
        return (
          <Link className="shortcut-card" href={`/explore?type=${type}`} key={type}>
            <span aria-hidden="true" className="shortcut-art" style={featured ? { backgroundImage: `url("${featured.posterImage}")` } : undefined}>
              {!featured && <Icon size={23} />}
            </span>
            <span className="shortcut-copy"><b>{label}</b><small>{note}</small></span>
            <ArrowRight aria-hidden="true" className="shortcut-arrow" size={17} />
          </Link>
        );
      })}
      <Link className="shortcut-card shortcut-card-list" href="/my-list">
        <span aria-hidden="true" className="shortcut-art shortcut-art-bookmark"><BookmarkCheck size={23} /></span>
        <span className="shortcut-copy"><b>My List</b><small>Your watchlist</small></span>
        <ArrowRight aria-hidden="true" className="shortcut-arrow" size={17} />
      </Link>
    </nav>
  );
}

const genreDefinitions = [
  { label: "Action", matches: ["action"] },
  { label: "Adventure", matches: ["adventure"] },
  { label: "Fantasy", matches: ["fantasy"] },
  { label: "Sci-Fi", matches: ["sci-fi", "science fiction"] },
  { label: "Comedy", matches: ["comedy"] },
  { label: "Romance", matches: ["romance", "romantic"] },
];

export function GenreShortcuts({ shows }: HomeSectionsProps) {
  const genres = useMemo(() => genreDefinitions.map((genre) => {
    const matches = shows.filter((show) => show.genres.some((value) => genre.matches.includes(value.trim().toLowerCase())));
    return { ...genre, count: matches.length, image: matches[0]?.bannerImage || matches[0]?.posterImage };
  }), [shows]);

  return (
    <section aria-labelledby="genre-shortcuts-title" className="genre-shortcuts" id="genres">
      <div className="home-section-heading"><h2 id="genre-shortcuts-title">Browse by genre</h2><Link href="/explore">View all <ArrowRight size={14} /></Link></div>
      <div className="genre-shortcuts-grid">
        {genres.map((genre) => (
          <Link className="genre-shortcut" href={`/explore?genre=${encodeURIComponent(genre.label)}`} key={genre.label} style={genre.image ? { backgroundImage: `linear-gradient(90deg, rgba(5,6,8,.88), rgba(5,6,8,.12)), url("${genre.image}")` } : undefined}>
            <span><b>{genre.label}</b><small>{genre.count} {genre.count === 1 ? "title" : "titles"}</small></span>
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ContinueWatchingRow({
  shows,
  resumeTargets,
  progressTimes,
  onMoreInfo,
}: {
  shows: Show[];
  resumeTargets: Record<string, { seasonNumber: number; episodeNumber: number }>;
  progressTimes: Record<string, number>;
  onMoreInfo: (show: Show) => void;
}) {
  const formatTime = (seconds: number) => {
    const minutes = Math.max(0, Math.ceil(seconds / 60));
    return `${minutes}m left`;
  };

  const durationInSeconds = (duration = "") => {
    const hours = Number(duration.match(/(\d+)\s*h/i)?.[1] || 0);
    const minutes = Number(duration.match(/(\d+)\s*m/i)?.[1] || 0);
    return (hours * 60 + minutes) * 60;
  };

  if (!shows.length) return null;

  return (
    <section aria-labelledby="continue-heading" className="continue-row" id="continue-watching">
      <div className="home-section-heading"><h2 id="continue-heading"><Play aria-hidden="true" fill="currentColor" size={15} /> Continue Watching</h2><Link href="/my-list">View all <ArrowRight size={14} /></Link></div>
      <div className="continue-track">
        {shows.map((show) => {
          const target = resumeTargets[String(show.slug || show.id)] || { seasonNumber: 1, episodeNumber: 1 };
          const episode = show.seasons.find((season) => season.seasonNumber === target.seasonNumber)?.episodes.find((item) => item.episodeNumber === target.episodeNumber);
          const seconds = progressTimes[String(show.slug || show.id)] || 0;
          const duration = durationInSeconds(episode?.duration);
          const percent = duration ? Math.max(3, Math.min(98, (seconds / duration) * 100)) : 12;
          const remain = duration ? Math.max(0, duration - seconds) : 0;
          const image = episode?.thumbnail || show.bannerImage || show.posterImage;
          return (
            <article className="continue-card" key={show.id}>
              <Link aria-label={`Resume ${show.title}`} className="continue-art" href={`/watch/${show.slug}?season=${target.seasonNumber}&episode=${target.episodeNumber}`} style={{ backgroundImage: `url("${image}")` }}>
                <span className="continue-play"><Play aria-hidden="true" fill="currentColor" size={17} /></span>
              </Link>
              <div aria-label={`${Math.round(percent)} percent watched`} className="continue-progress"><span style={{ width: `${percent}%` }} /></div>
              <div className="continue-copy">
                <div><Link href={`/watch/${show.slug}?season=${target.seasonNumber}&episode=${target.episodeNumber}`}>{show.title}</Link><small>{show.type === "movie" ? "Movie" : `S${target.seasonNumber} E${target.episodeNumber}`} {episode?.title ? `· ${episode.title}` : ""}</small></div>
                <button aria-label={`More information about ${show.title}`} onClick={() => onMoreInfo(show)} type="button"><Info size={15} /></button>
              </div>
              <small className="continue-remaining">{remain ? formatTime(remain) : "Continue watching"}</small>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function FeatureStrip() {
  return (
    <section aria-label="Available features" className="feature-strip">
      <div><span><RotateCw size={21} /></span><p><b>Resume playback</b><small>Pick up from your saved progress</small></p></div>
      <div><span><BookmarkCheck size={21} /></span><p><b>Personal watchlist</b><small>Keep favorites on this device</small></p></div>
      <div><span><Clapperboard size={21} /></span><p><b>Multiple sources</b><small>Switch between available streams</small></p></div>
    </section>
  );
}