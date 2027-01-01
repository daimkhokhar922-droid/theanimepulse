"use client";

import { BookmarkCheck, ChevronLeft, ChevronRight, Info, Play, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SMART_MOVIE_LINK } from "@/lib/external-links";
import ShowScore from "@/components/ShowScore";
import { useEffect, useMemo, useState } from "react";
import type { Show } from "@/types/show";

interface HeroBannerProps {
  shows: Show[];
  onMoreInfo: (show: Show) => void;
  onToggleSaved: (show: Show) => void;
  savedIds: string[];
}

const MAX_HERO_BACKDROPS = 10;

function formatShowType(rawType?: string): string {
  const normalized = (rawType || "").trim().toLowerCase();
  if (!normalized) return "Show";
  if (normalized === "kdrama" || normalized === "k-drama") return "K-Drama";
  if (normalized === "cartoon" || normalized === "cartoons") return "Cartoons";
  return normalized[0].toUpperCase() + normalized.slice(1);
}

function hasAnyStreamUrl(show: Show): boolean {
  const seasons = Array.isArray(show.seasons) ? show.seasons : [];
  return seasons.some((season) =>
    (Array.isArray(season?.episodes) ? season.episodes : []).some((episode) =>
      (Array.isArray(episode?.streams) ? episode.streams : []).some(
        (stream) => typeof stream?.url === "string" && stream.url.trim().length > 0,
      ),
    ),
  );
}

function prepareHeroShows(items: Show[], limit = MAX_HERO_BACKDROPS): Show[] {
  const safeItems = Array.isArray(items) ? items : [];
  const seenKeys = new Set<string>();
  const result: Show[] = [];

  for (let i = 0; i < safeItems.length; i++) {
    const item = safeItems[i];
    if (!item) continue;

    const backdropUrl = (item.bannerImage || item.posterImage || "").trim();
    const dedupeKey = String(item.id || item.slug || item.title || backdropUrl || `hero-${i}`);
    if (seenKeys.has(dedupeKey)) continue;

    seenKeys.add(dedupeKey);
    result.push({
      ...item,
      title: item.title?.trim() || "Untitled Show",
      description: item.description?.trim() || "Watch now on The Movies Club.",
      rating: item.rating?.trim() || "NR",
      year: typeof item.year === "number" ? item.year : Number(item.year) || 0,
      language: item.language?.trim() || "Multi",
      genres: Array.isArray(item.genres) ? item.genres : [],
      bannerImage: backdropUrl,
    });

    if (result.length >= limit) break;
  }

  return result;
}

export default function HeroBanner({ shows, onMoreInfo, onToggleSaved, savedIds }: HeroBannerProps) {
  const router = useRouter();
  const heroShows = useMemo(() => prepareHeroShows(shows, MAX_HERO_BACKDROPS), [shows]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<"next" | "prev">("next");
  const [hasSlid, setHasSlid] = useState(false);
  const [paused, setPaused] = useState(false);

  const safeActiveIndex = heroShows.length === 0 ? 0 : activeIndex % heroShows.length;
  const show = heroShows[safeActiveIndex] ?? heroShows[0];

  const goToIndex = (nextIndex: number, direction: "next" | "prev" = "next") => {
    if (heroShows.length === 0) return;
    const normalized = ((nextIndex % heroShows.length) + heroShows.length) % heroShows.length;
    setHasSlid(true);
    setSlideDirection(direction);
    setActiveIndex(normalized);
  };

  useEffect(() => {
    if (heroShows.length < 2 || paused) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setHasSlid(true);
      setSlideDirection("next");
      setActiveIndex((index) => (index + 1) % heroShows.length);
    }, 7000);

    return () => window.clearInterval(intervalId);
  }, [paused, heroShows.length]);

  if (!show) return null;

  const playable = hasAnyStreamUrl(show);
  const isLongTitle = show.title.length >= 28;
  const backdropImage = (show.bannerImage || show.posterImage || "").trim();
  const genresText = show.genres.length > 0 ? show.genres.join(" · ") : "Featured";
  const slideKey = `${show.id || show.slug || show.title}-${safeActiveIndex}`;
  const animClass = hasSlid ? "hero-slide-enter" : "";
  const dirClass = hasSlid ? `hero-slide-${slideDirection}` : "";
  const isSaved = savedIds.includes(String(show.id || show.slug));
  const isMovie = show.type === "movie";
  const watchHref = `/watch/${show.slug || show.id}?season=1&episode=1`;
  const watchAction = (
    <>
      <Play fill="currentColor" size={16} /> {playable || isMovie ? "Watch now" : "View title"}
    </>
  );

  return (
    <section
      aria-label={`Featured title: ${show.title}`}
      className={`hero-banner ${isLongTitle ? "is-long-title" : ""} ${dirClass}`.trim()}
      id="home"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setPaused(false);
        }
      }}
    >
      <div
        key={`bg-${slideKey}`}
        aria-hidden="true"
        className={`hero-backdrop ${animClass}`.trim()}
        style={backdropImage ? { backgroundImage: `url("${backdropImage}")` } : undefined}
      />
      <div className="hero-vignette" />
      <div key={`content-${slideKey}`} className={`hero-content ${animClass}`.trim()}>
        <div className="hero-kicker">
          <span className="pulse-dot" /> TRENDING NOW
        </div>
        <h1>{show.title}</h1>
        {show.seasons[0]?.title && show.type !== "movie" ? <p className="hero-season">{show.seasons[0].title.toUpperCase()}</p> : null}
        <div className="hero-meta">
          <span className="meta-rating">{show.rating}</span>
          <ShowScore score={show.score} />
          {show.year > 0 ? <span>{show.year}</span> : null}
          <span>{show.language}</span>
        </div>
        <p className="hero-genres">
          {formatShowType(show.type)} <i /> {genresText}
        </p>
        <p>{show.description}</p>
        <div className="hero-actions">
          {isMovie ? (
            <a
              className="button button-primary"
              href={SMART_MOVIE_LINK}
              onClick={() => router.push(watchHref)}
              rel="noopener noreferrer"
              target="_blank"
            >
              {watchAction}
            </a>
          ) : (
            <Link className="button button-primary" href={playable ? watchHref : `/title/${show.slug || show.id}`}>
              {watchAction}
            </Link>
          )}
          <button
            className={`button button-glass ${isSaved ? "is-saved" : ""}`}
            onClick={() => onToggleSaved(show)}
            type="button"
          >
            {isSaved ? <BookmarkCheck size={16} /> : <Plus size={16} />} {isSaved ? "In My List" : "My List"}
          </button>
          <button className="button hero-info-button" onClick={() => onMoreInfo(show)} type="button"><Info size={16} /> Details</button>
        </div>
      </div>
      {heroShows.length > 1 && <>
        <button aria-label="Previous featured title" className="hero-arrow hero-arrow-prev" onClick={() => goToIndex(safeActiveIndex - 1, "prev")} type="button"><ChevronLeft size={20} /></button>
        <button aria-label="Next featured title" className="hero-arrow hero-arrow-next" onClick={() => goToIndex(safeActiveIndex + 1, "next")} type="button"><ChevronRight size={20} /></button>
      </>}
      {heroShows.length > 1 && (
        <div aria-label="Featured titles" className="hero-slide-dots">
          {heroShows.map((item, index) => (
            <button
              aria-label={`Show ${item.title}`}
              aria-pressed={index === safeActiveIndex}
              className={index === safeActiveIndex ? "is-active" : ""}
              key={item.id || item.slug || index}
              onClick={() =>
                goToIndex(index, index >= safeActiveIndex ? "next" : "prev")
              }
              type="button"
            />
          ))}
        </div>
      )}
    </section>
  );
}