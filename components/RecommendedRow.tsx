"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useRef } from "react";

import { getWatchUrl } from "@/lib/catalog";
import type { Show } from "@/types/show";

function cleanDisplayTitle(rawTitle: string): string {
  const title = rawTitle.trim().replace(/\s+/g, " ");

  return title
    .replace(
      /(\(\s*hindi(?:\s*dubbed)?\s*\)|\bhindi\s+dubbed\b|\bhindi\b)\s*([(\[]?\s*hindi(?:\s*dubbed)?\s*[)\]]?)$/i,
      "$1",
    )
    .trim();
}

interface RecommendedRowProps {
  shows: Show[];
  title?: string;
  eyebrow?: string;
}

export default function RecommendedRow({
  shows,
  title = "Recommended for You",
  eyebrow = "More like this",
}: RecommendedRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  // Remove duplicate IDs to prevent React key warnings.
  const uniqueShows = useMemo(() => {
    const seenIds = new Set<string>();

    return shows
      .filter((show) => {
        const id = String(show.id || show.slug || "").trim();

        if (!id) return true;
        if (seenIds.has(id)) return false;

        seenIds.add(id);
        return true;
      })
      .map((show, index) => ({
        show,
        key: String(
          show.id ||
          show.slug ||
          `recommended-${index}`,
        ).trim(),
      }));
  }, [shows]);

  if (uniqueShows.length === 0) {
    return null;
  }

  // Scroll the recommendation row.
  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;

    if (!track) return;

    const maxScrollLeft =
      track.scrollWidth - track.clientWidth;

    const step = track.clientWidth * 0.78;

    if (direction === 1 && track.scrollLeft >= maxScrollLeft - 4) {
      track.scrollTo({
        left: 0,
        behavior: "smooth",
      });
      return;
    }

    if (direction === -1 && track.scrollLeft <= 4 && maxScrollLeft > 0) {
      track.scrollTo({
        left: maxScrollLeft,
        behavior: "smooth",
      });
      return;
    }

    track.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  };

  return (
    <section
      className="content-row watch-recommendations"
      id="recommended"
    >
      {/* Row heading */}
      <div className="row-heading">
        <div>
          <h2>{title}</h2>

          {eyebrow && (
            <span className="row-eyebrow">
              {eyebrow}
            </span>
          )}
        </div>

        <div className="row-controls">
          <span className="row-count">
            {String(uniqueShows.length).padStart(2, "0")} TITLES
          </span>

          <button
            aria-label={`Scroll ${title} left`}
            onClick={() => scroll(-1)}
            type="button"
          >
            <ChevronLeft size={17} />
          </button>

          <button
            aria-label={`Scroll ${title} right`}
            onClick={() => scroll(1)}
            type="button"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {/* Recommendation cards */}
      <div className="row-track" ref={trackRef}>
        {uniqueShows.map(({ show, key }) => {
          const poster = (
            show.posterImage ||
            show.bannerImage ||
            ""
          ).trim();

          const href = getWatchUrl(show);
          const displayTitle = cleanDisplayTitle(show.title);

          return (
            <Link
              className="show-card recommendation-card"
              href={href}
              key={key}
            >
              {poster ? (
                <Image
                  alt={displayTitle || "Movie poster"}
                  className="show-poster"
                  src={poster}
                  width={300}
                  height={450}
                  sizes="(max-width: 600px) 42vw, (max-width: 1024px) 22vw, 180px"
                  loading="lazy"
                  unoptimized
                />
              ) : (
                <div className="show-poster is-placeholder" />
              )}

              <div className="show-meta">
                <strong>{displayTitle}</strong>

                <span>
                  {show.language}
                  {show.year ? ` · ${show.year}` : ""}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}