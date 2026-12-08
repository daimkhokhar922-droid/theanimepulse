"use client";

import AdBanner from "@/components/AdBanner";
import { ArrowLeft, Bookmark, Check, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Show } from "@/types/show";

interface ShowDetailsProps {
  show: Show;
}

export default function ShowDetails({ show }: ShowDetailsProps) {
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = window.localStorage.getItem("tap-my-list");
      return saved ? JSON.parse(saved) as string[] : [];
    } catch {
      window.localStorage.removeItem("tap-my-list");
      return [];
    }
  });

  const toggleSaved = () => {
    setSavedIds((current) => {
      const next = current.includes(show.id) ? current.filter((id) => id !== show.id) : [...current, show.id];
      window.localStorage.setItem("tap-my-list", JSON.stringify(next));
      return next;
    });
  };

  const saved = savedIds.includes(show.id);

  const firstEpisode = show.seasons[0]?.episodes[0];
  const episodeCount = show.seasons.reduce((total, season) => total + season.episodes.length, 0);

  return (
    <main className="details-page">
      <header className="details-nav">
        <Link className="watch-back" href="/"><ArrowLeft size={18} /><span>Back to browse</span></Link>
        <Link className="watch-brand" href="/"><span>THE ANIME</span><b>PULSE</b></Link>
      </header>

      <section className="details-hero" style={{ backgroundImage: `url("${show.bannerImage}")` }}>
        <div className="details-hero-shade" />
        <div className="details-hero-inner">
          <div className="details-poster" style={{ backgroundImage: `url("${show.posterImage}")` }} />
          <div className="details-main">
            <span className="details-kicker">THE ANIME PULSE ORIGINAL</span>
            <h1>{show.title}</h1>
            <div className="modal-meta">
              <span className="match-score">98% Match</span>
              <span>{show.year}</span>
              <span className="meta-rating">{show.rating}</span>
              <span>{show.language}</span>
              <span>{episodeCount} episodes</span>
            </div>
            <div className="modal-actions">
              {firstEpisode && firstEpisode.streams.length > 0 && (
                <Link className="button button-primary" href={`/watch/${show.slug}?season=1&episode=1`}>
                  <Play fill="currentColor" size={18} /> Play episode 1
                </Link>
              )}
              <button className={`details-save ${saved ? "is-saved" : ""}`} onClick={toggleSaved} type="button">
                {saved ? <Check size={18} /> : <Bookmark size={18} />} {saved ? "In My List" : "My List"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="details-content">
        <div className="details-story">
          <h2>Story</h2>
          <p>{show.description}</p>
          <div className="details-tags">{show.genres.map((genre) => <span key={genre}>{genre}</span>)}</div>
        </div>
        <aside className="details-facts">
          <dl>
            <div><dt>Type</dt><dd>{show.type === "kdrama" ? "K-Drama" : show.type === "cartoon" ? "Cartoons" : show.type[0].toUpperCase() + show.type.slice(1)}</dd></div>
            <div><dt>Released</dt><dd>{show.year}</dd></div>
            <div><dt>Audio</dt><dd>{show.language}</dd></div>
            <div><dt>Episodes</dt><dd>{episodeCount}</dd></div>
          </dl>
        </aside>

        <section className="details-episodes">
          <div className="episode-heading"><div><span className="row-eyebrow">WATCH THE STORY</span><h3>Episodes</h3></div></div>
          <div className="episode-list">
            {show.seasons.flatMap((season) => season.episodes.map((episode) => {
              const key = `${season.seasonNumber}-${episode.episodeNumber}`;
              const content = (
                <>
                  <span className="episode-number">{String(episode.episodeNumber).padStart(2, "0")}</span>
                  <span className="episode-image" style={{ backgroundImage: `url("${episode.thumbnail}")` }}>
                    {episode.streams.length > 0 && <Play fill="currentColor" size={18} />}
                  </span>
                  <span className="episode-copy">
                    <b>{episode.title}</b>
                    <small>Episode {episode.episodeNumber}{episode.streams.length === 0 ? " · Video unavailable" : ""}</small>
                  </span>
                  <span className="episode-duration">{episode.duration}</span>
                </>
              );

              return episode.streams.length > 0 ? (
                <Link className="modal-episode" href={`/watch/${show.slug}?season=${season.seasonNumber}&episode=${episode.episodeNumber}`} key={key}>
                  {content}
                </Link>
              ) : (
                <div aria-disabled="true" className="modal-episode is-unavailable" key={key}>
                  {content}
                </div>
              );
            }))}
          </div>
        </section>
      </section>

      <AdBanner />
      <footer className="watch-footer"><span>© 2026 THE ANIME PULSE</span><span>Enjoy the story.</span></footer>
    </main>
  );
}
