"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { getWatchUrl } from "@/lib/catalog";
import type { Show } from "@/types/show";

function cleanDisplayTitle(rawTitle: string): string {
  const normalized = rawTitle.trim().replace(/\s+/g, " ");
  const hasHindiDubbed =
    /(\(\s*hindi(?:\s*dubbed)?\s*\)|\[\s*hindi(?:\s*dubbed)?\s*\]|\bhindi\s+dubbed\b)/i.test(
      normalized,
    );

  if (!hasHindiDubbed) return normalized;

  let seenFirst = false;
  return normalized
    .replace(
      /(\(\s*hindi(?:\s*dubbed)?\s*\)|\[\s*hindi(?:\s*dubbed)?\s*\]|\bhindi\s+dubbed\b|\bhindi\b)/gi,
      (match) => {
        if (!seenFirst) {
          seenFirst = true;
          return match;
        }
        return "";
      },
    )
    .replace(/\s*-\s*$/g, "")
    .replace(/\s{2,}/g, " ")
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

  if (!shows || shows.length === 0) return null;

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    const maxScrollLeft = track.scrollWidth - track.clientWidth;
    const step = track.clientWidth * 0.78;

    if (direction === 1 && track.scrollLeft >= maxScrollLeft - 4) {
      track.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }

    if (direction === -1 && track.scrollLeft <= 4 && maxScrollLeft > 0) {
      track.scrollTo({ left: maxScrollLeft, behavior: "smooth" });
      return;
    }

    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <section className="content-row watch-recommendations" id="recommended">
      <div className="row-heading">
        <div>
          <h2>{title}</h2>
          {eyebrow && <span className="row-eyebrow">{eyebrow}</span>}
        </div>
        <div className="row-controls">
          <span className="row-count">{String(shows.length).padStart(2, "0")} TITLES</span>
          <button aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)} type="button">
            <ChevronLeft size={17} />
          </button>
          <button aria-label={`Scroll ${title} right`} onClick={() => scroll(1)} type="button">
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="row-track" ref={trackRef}>
        {shows.map((show) => {
          const poster = (show.posterImage || show.bannerImage || "").trim();
          const href = getWatchUrl(show);
          const displayTitle = cleanDisplayTitle(show.title);
          const titleHasLanguage = /hindi/i.test(displayTitle);
          const metaLanguage =
            show.language && !titleHasLanguage ? String(show.language).trim() : "";
          const metaLine = [metaLanguage, show.year ? String(show.year) : ""]
            .filter(Boolean)
            .join(" · ");

          return (
            <Link className="show-card recommendation-card" href={href} key={show.id || show.slug}>
              {poster ? (
                <img
                  alt={displayTitle}
                  className="show-poster"
                  loading="lazy"
                  src={poster}
                />
              ) : (
                <div className="show-poster is-placeholder" />
              )}
              <div className="show-meta">
                <strong>{displayTitle}</strong>
                <span>{metaLine}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}