"use client";

import { Bookmark, Check, Info, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SMART_MOVIE_LINK } from "@/lib/external-links";
import ShowScore from "@/components/ShowScore";
import type { Show } from "@/types/show";

interface ShowCardProps {
  show: Show;
  saved: boolean;
  onToggleSaved: (show: Show) => void;
  onMoreInfo: (show: Show) => void;
  resumeTarget?: { seasonNumber: number; episodeNumber: number };
  rank?: number;
}

export default function ShowCard({
  show,
  saved,
  onToggleSaved,
  onMoreInfo,
  resumeTarget,
  rank,
}: ShowCardProps) {
  const router = useRouter();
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
  const playbackHref = `/watch/${hrefSlug}?season=${playbackSeason}&episode=${playbackEpisode}`;
  const isNew = show.year > 0 && show.year >= new Date().getFullYear() - 1;
  const isMovie = show.type === "movie";

  return (
    <article className="show-card">
      <div className="card-art" style={{ backgroundImage: `url("${posterUrl}")` }}>
        <div className="card-shade" />
        {rank ? <span className="card-rank">{String(rank).padStart(2, "0")}</span> : null}
        {isNew ? <span className="card-new">NEW</span> : null}
        <div className="card-actions">
          <button aria-label={`More information about ${show.title}`} className="card-info" onClick={() => onMoreInfo(show)} type="button"><Info size={16} /></button>
          <button aria-label={saved ? `Remove ${show.title} from My List` : `Add ${show.title} to My List`} className={`card-save ${saved ? "is-saved" : ""}`} onClick={() => onToggleSaved(show)} type="button">
            {saved ? <Check size={16} /> : <Bookmark size={16} />}
          </button>
        </div>
        {(playable || isMovie) && (isMovie ? (
          <a
            aria-label={`Watch ${show.title}`}
            className="card-play"
            href={SMART_MOVIE_LINK}
            onClick={() => router.push(playbackHref)}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Play fill="currentColor" size={18} />
          </a>
        ) : (
          <Link aria-label={`${resumeTarget ? "Resume" : "Play"} ${show.title}`} className={`card-play ${resumeTarget ? "card-play--resume" : ""}`} href={playbackHref}>
            <Play fill="currentColor" size={18} />
          </Link>
        ))}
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
          <p>{stampLabel}{show.year ? ` · ${show.year}` : ""}</p>
          <ShowScore compact score={show.score} />
        </div>
      </div>
    </article>
  );
}