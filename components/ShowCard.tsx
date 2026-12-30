"use client";

import { Check, Info, Play, Plus } from "lucide-react";
import Link from "next/link";
import ShowScore from "@/components/ShowScore";
import type { Show } from "@/types/show";

interface ShowCardProps {
  show: Show;
  saved: boolean;
  onToggleSaved: (show: Show) => void;
  onMoreInfo: (show: Show) => void;
  resumeTarget?: { seasonNumber: number; episodeNumber: number };
}

export default function ShowCard({
  show,
  saved,
  onToggleSaved,
  onMoreInfo,
  resumeTarget,
}: ShowCardProps) {
  const episodeCount = show.seasons.reduce(
    (total, season) => total + season.episodes.length,
    0,
  );
  const playable = show.seasons.some((season) =>
    season.episodes.some((episode) => episode.streams.length > 0),
  );

  const rawKind = String(show.type || "").trim().toLowerCase();
  const stampLabel =
    rawKind === "kdrama" || rawKind === "k-drama"
      ? "K-DRAMA"
      : rawKind === "cartoon"
        ? "CARTOONS"
        : (show.type || "SHOW").toUpperCase();

  const posterUrl = show.posterImage || "";
  const hrefSlug = show.slug || show.id;
  const playbackSeason = resumeTarget?.seasonNumber ?? 1;
  const playbackEpisode = resumeTarget?.episodeNumber ?? 1;
  const subtitleText =
    Array.isArray(show.subtitles) && show.subtitles.length > 0
      ? `Sub: ${show.subtitles.join(", ")}`
      : null;

  return (
    <article className="show-card">
      <div
        className="card-art"
        style={{ backgroundImage: `url("${posterUrl}")` }}
      >
        <div className="card-shade" />
        <div className="card-stamp">
          <span>{stampLabel}</span>
          <i />
          {show.year}
          {show.status ? (
            <>
              <i />
              <span>{show.status}</span>
            </>
          ) : null}
        </div>
        <div className="card-preview">
          <div className="card-preview-top">
            <span className="card-type">{show.language}</span>
            <button
              aria-label={`More information about ${show.title}`}
              className="card-info"
              onClick={() => onMoreInfo(show)}
              type="button"
            >
              <Info size={17} />
            </button>
          </div>
          <h3>{show.title}</h3>
          <p>
            {resumeTarget
              ? `S${playbackSeason} · E${playbackEpisode} · Continue`
              : episodeCount
                ? `${episodeCount} ${episodeCount === 1 ? "feature" : "episodes"}`
                : show.rating}
            {!resumeTarget && subtitleText ? ` · ${subtitleText}` : ""}
          </p>
          <div className="card-actions">
            {playable && (
              <Link
                aria-label={`${resumeTarget ? "Resume" : "Play"} ${show.title}`}
                className={`card-play ${resumeTarget ? "card-play--resume" : ""}`}
                href={`/watch/${hrefSlug}?season=${playbackSeason}&episode=${playbackEpisode}`}
              >
                <Play fill="currentColor" size={16} />
              </Link>
            )}
            <button
              aria-label={
                saved
                  ? `Remove ${show.title} from My List`
                  : `Add ${show.title} to My List`
              }
              className={`card-save ${saved ? "is-saved" : ""}`}
              onClick={() => onToggleSaved(show)}
              type="button"
            >
              {saved ? <Check size={17} /> : <Plus size={17} />}
            </button>
          </div>
        </div>
      </div>
      <div className="show-card-copy">
        <button
          className="card-title"
          onClick={() => onMoreInfo(show)}
          type="button"
        >
          {show.title}
        </button>
        <div className="show-card-rating-row">
          <p>{show.genres.join(" · ") || stampLabel}</p>
          <ShowScore compact score={show.score} />
        </div>
      </div>
    </article>
  );
}