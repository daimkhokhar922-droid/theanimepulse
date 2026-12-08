"use client";

import { Check, ExternalLink, Play, Plus, ThumbsUp, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Show } from "@/types/show";

interface ShowModalProps {
  show: Show | null;
  saved: boolean;
  onClose: () => void;
  onToggleSaved: (show: Show) => void;
}

interface ContentLikeStats {
  viewers: number;
  likes: number;
  percentage: number | null;
}

export default function ShowModal({ show, saved, onClose, onToggleSaved }: ShowModalProps) {
  const [seasonNumber, setSeasonNumber] = useState(() => show?.seasons[0]?.seasonNumber ?? 1);
  const [loadedLikeStats, setLoadedLikeStats] = useState<(ContentLikeStats & { slug: string }) | null>(null);
  const activeSeason = show?.seasons.find((season) => season.seasonNumber === seasonNumber) ?? show?.seasons[0];
  const playable = show?.seasons.some((season) => season.episodes.some((episode) => episode.streams.length > 0)) ?? false;
  const showSlug = show?.slug;
  const likeStats = showSlug && loadedLikeStats?.slug === showSlug ? loadedLikeStats : null;

  useEffect(() => {
    if (!showSlug) return;
    let active = true;

    fetch(`/api/engagement?slug=${encodeURIComponent(showSlug)}`, { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<ContentLikeStats> : null)
      .then((stats) => {
        if (active && stats) setLoadedLikeStats({ slug: showSlug, ...stats });
      })
      .catch(() => undefined);

    return () => { active = false; };
  }, [showSlug]);

  useEffect(() => {
    if (!show) return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("modal-open");
    };
  }, [show, onClose]);

  if (!show) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-label={`${show.title} details`} aria-modal="true" className="show-modal" role="dialog">
        <div className="modal-art" style={{ backgroundImage: `url("${show.bannerImage}")` }}>
          <div className="modal-art-shade" />
          {likeStats && <div aria-label={likeStats.percentage === null ? "No viewer ratings yet" : `${likeStats.percentage}% of viewers liked this title`} className="backdrop-like-badge"><ThumbsUp fill="currentColor" size={14} />{likeStats.percentage === null ? <span>No viewer ratings yet</span> : <><strong>{likeStats.percentage}%</strong><span>of viewers liked</span></>}</div>}
          <button aria-label="Close details" className="modal-close" onClick={onClose} type="button"><X size={20} /></button>
          <div className="modal-art-title"><span>THE ANIME PULSE ORIGINALS</span><h2>{show.title}</h2></div>
        </div>
        <div className="modal-body">
          <div className="modal-summary">
            <div className="modal-actions">
              {playable && <Link className="button button-primary" href={`/watch/${show.slug}?season=1&episode=1`} onClick={onClose}><Play fill="currentColor" size={17} /> Play</Link>}
              {show.tmdbUrl && <a className="button button-glass" href={show.tmdbUrl} rel="noreferrer" target="_blank"><ExternalLink size={17} /> TMDB details</a>}
              <button aria-label={saved ? "Remove from My List" : "Add to My List"} className={`round-action ${saved ? "is-saved" : ""}`} onClick={() => onToggleSaved(show)} type="button">{saved ? <Check size={19} /> : <Plus size={19} />}</button>
            </div>
            <div className="modal-meta"><span>{show.year}</span><span className="meta-rating">{show.rating}</span><span>HD</span></div>
            <p>{show.description}</p>
            <div className="genre-line"><span>Genres:</span> {show.genres.join(", ")}</div>
            <div className="genre-line"><span>Audio:</span> {show.language} <i /> English Original</div>
          </div>
          {show.seasons.length > 0 && <div className="episode-heading">
            <div><span className="row-eyebrow">WATCH THE STORY</span><h3>Episodes &amp; More</h3></div>
            <label className="season-select-label">
              <span className="visually-hidden">Choose season</span>
              <select onChange={(event) => setSeasonNumber(Number(event.target.value))} value={activeSeason?.seasonNumber}>
                {show.seasons.map((season) => <option key={season.seasonNumber} value={season.seasonNumber}>{season.title}</option>)}
              </select>
            </label>
          </div>}
          {show.seasons.length > 0 && <div className="episode-list">
            {activeSeason?.episodes.map((episode) => (
              <Link className="modal-episode" href={`/watch/${show.slug}?season=${activeSeason.seasonNumber}&episode=${episode.episodeNumber}`} key={episode.episodeNumber} onClick={onClose}>
                <span className="episode-number">{String(episode.episodeNumber).padStart(2, "0")}</span>
                <span className="episode-image" style={{ backgroundImage: `url("${episode.thumbnail}")` }}><Play fill="currentColor" size={18} /></span>
                <span className="episode-copy"><b>{episode.title}</b><small>Episode {episode.episodeNumber}</small></span>
                <span className="episode-duration">{episode.duration}</span>
              </Link>
            ))}
          </div>}
        </div>
      </section>
    </div>
  );
}