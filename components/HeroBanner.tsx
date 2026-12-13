import { Info, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Show } from "@/types/show";

interface HeroBannerProps {
  shows: Show[];
  onMoreInfo: (show: Show) => void;
}

const MAX_HERO_BACKDROPS = 10;

function prepareHeroShows(items: Show[], limit = MAX_HERO_BACKDROPS): Show[] {
  const seenBackdrops = new Set<string>();
  const result: Show[] = [];

  for (const item of items) {
    const backdropUrl = (item.bannerImage || item.posterImage || "").trim();
    if (!backdropUrl || seenBackdrops.has(backdropUrl)) continue;

    seenBackdrops.add(backdropUrl);
    result.push({
      ...item,
      bannerImage: backdropUrl,
    });

    if (result.length >= limit) break;
  }

  return result;
}

export default function HeroBanner({ shows, onMoreInfo }: HeroBannerProps) {
  const heroShows = prepareHeroShows(shows, MAX_HERO_BACKDROPS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndex((current) => (heroShows.length === 0 ? 0 : current % heroShows.length));
  }, [heroShows.length]);

  const show = heroShows[activeIndex] ?? heroShows[0];

  useEffect(() => {
    if (
      heroShows.length < 2 ||
      paused ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % heroShows.length);
    }, 3000);

    return () => window.clearInterval(intervalId);
  }, [paused, heroShows.length]);

  if (!show) return null;

  const playable = show.seasons.some((season) =>
    season.episodes.some((episode) => episode.streams.length > 0),
  );
  const isLongTitle = show.title.length >= 28;
  const backdropImage = show.bannerImage || show.posterImage;

  return (
    <section
      aria-label={`Featured title: ${show.title}`}
      className={`hero-banner ${isLongTitle ? "is-long-title" : ""}`}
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
        aria-hidden="true"
        className="hero-backdrop"
        style={{ backgroundImage: `url("${backdropImage}")` }}
      />
      <div className="hero-vignette" />
      <div className="hero-content">
        <div className="hero-kicker">
          <span className="pulse-dot" /> FEATURED THIS WEEK
        </div>
        <h1>{show.title}</h1>
        <div className="hero-meta">
          <span className="meta-rating">{show.rating}</span>
          <span>{show.year}</span>
          <span>{show.language}</span>
        </div>
        <p className="hero-genres">
          {show.type === "kdrama"
            ? "K-Drama"
            : show.type === "cartoon"
              ? "Cartoons"
              : show.type[0].toUpperCase() + show.type.slice(1)}{" "}
          <i /> {show.genres.join(" · ")}
        </p>
        <p>{show.description}</p>
        <div className="hero-actions">
          {playable && (
            <Link
              className="button button-primary"
              href={`/watch/${show.slug}?season=1&episode=1`}
            >
              <Play fill="currentColor" size={16} /> Play now
            </Link>
          )}
          <button
            className="button button-glass"
            onClick={() => onMoreInfo(show)}
            type="button"
          >
            <Info size={16} /> More info
          </button>
        </div>
      </div>
      {heroShows.length > 1 && (
        <div aria-label="Featured titles" className="hero-slide-dots">
          {heroShows.map((item, index) => (
            <button
              aria-label={`Show ${item.title}`}
              aria-pressed={index === activeIndex}
              className={index === activeIndex ? "is-active" : ""}
              key={item.id}
              onClick={() => setActiveIndex(index)}
              type="button"
            />
          ))}
        </div>
      )}
    </section>
  );
}