"use client";

import { Bookmark, Check, Play } from "lucide-react";
import Link from "next/link";
import ShowScore from "@/components/ShowScore";
import SiteFrame from "@/components/SiteFrame";
import { useEffect, useState } from "react";
import type { Show } from "@/types/show";

interface ShowDetailsProps {
  show: Show;
}

export default function ShowDetails({ show }: ShowDetailsProps) {
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("tap-my-list");
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      setSavedIds(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : []);
    } catch {
      setSavedIds([]);
    }
  }, []);

  const toggleSaved = () => {
    setSavedIds((current) => {
      const next = current.includes(show.id) ? current.filter((id) => id !== show.id) : [...current, show.id];
      try {
        window.localStorage.setItem("tap-my-list", JSON.stringify(next));
      } catch {
        return current;
      }
      window.dispatchEvent(new Event("tap-my-list-change"));
      return next;
    });
  };

  const saved = savedIds.includes(show.id);

  const firstEpisode = show.seasons[0]?.episodes[0];
  const episodeCount = show.seasons.reduce((total, season) => total + season.episodes.length, 0);

  return (
    <SiteFrame className="details-shell">
    <main className="details-page">
      <section className="details-hero" style={{ backgroundImage: `url("${show.bannerImage}")` }}>
        <div className="details-hero-shade" />
        <div className="details-hero-inner">
          <div aria-label={`${show.title} poster`} className="details-poster" role="img" style={{ backgroundImage: `url("${show.posterImage}")` }} />
          <div className="details-main">
            <span className="details-kicker">{show.type === "kdrama" ? "K-DRAMA" : show.type.toUpperCase()} · {show.year || "RELEASE YEAR UNKNOWN"}</span>
            <h1>{show.title}</h1>
            <div className="modal-meta">
              <span>{show.year}</span>
              <span className="meta-rating">{show.rating}</span>
              <ShowScore score={show.score} />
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
            <div><dt>Score</dt><dd><ShowScore score={show.score} /></dd></div>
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

    </main>
    </SiteFrame>
  );
}
