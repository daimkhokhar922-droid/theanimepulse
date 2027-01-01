"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Show } from "@/types/show";
import ShowCard from "@/components/ShowCard";

interface ContentRowProps {
  id?: string;
  title: string;
  eyebrow?: string;
  shows: Show[];
  savedIds: string[];
  onToggleSaved: (show: Show) => void;
  onMoreInfo: (show: Show) => void;
  autoSlide?: boolean;
  slideIntervalMs?: number;
  resumeTargets?: Record<string, { seasonNumber: number; episodeNumber: number }>;
  ranked?: boolean;
  viewAllHref?: string;
}

export default function ContentRow({
  id,
  title,
  eyebrow,
  shows,
  savedIds,
  onToggleSaved,
  onMoreInfo,
  autoSlide,
  slideIntervalMs = 5500,
  resumeTargets,
  ranked = false,
  viewAllHref,
}: ContentRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const shouldAutoSlide = autoSlide ?? id === "trending";

  useEffect(() => {
    const track = trackRef.current;
    if (!shouldAutoSlide || !track || shows.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const intervalId = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;

      const maxScrollLeft = el.scrollWidth - el.clientWidth;
      if (maxScrollLeft <= 4) return;

      const step = Math.max(el.clientWidth * 0.55, 180);
      if (el.scrollLeft + step >= maxScrollLeft - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, slideIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [shouldAutoSlide, shows.length, paused, slideIntervalMs]);

  if (shows.length === 0) return null;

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
    <section
      className="content-row"
      id={id}
      onMouseEnter={() => {
        if (shouldAutoSlide) setPaused(true);
      }}
      onMouseLeave={() => {
        if (shouldAutoSlide) setPaused(false);
      }}
      onFocusCapture={() => {
        if (shouldAutoSlide) setPaused(true);
      }}
      onBlurCapture={(event) => {
        if (!shouldAutoSlide) return;
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setPaused(false);
        }
      }}
      onPointerDown={() => {
        if (shouldAutoSlide) setPaused(true);
      }}
      onPointerUp={() => {
        if (shouldAutoSlide) setPaused(false);
      }}
      onPointerCancel={() => {
        if (shouldAutoSlide) setPaused(false);
      }}
    >
      <div className="row-heading">
        <div>
          <h2>{title}</h2>
          {eyebrow && <span className="row-eyebrow">{eyebrow}</span>}
        </div>
        <div className="row-controls">
          {viewAllHref && <Link className="row-view-all" href={viewAllHref}>View All <ChevronRight size={14} /></Link>}
          <button aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)} type="button">
            <ChevronLeft size={17} />
          </button>
          <button aria-label={`Scroll ${title} right`} onClick={() => scroll(1)} type="button">
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      <div className="row-track" ref={trackRef}>
        {shows.map((show, index) => (
          <ShowCard
            key={show.id}
            onMoreInfo={onMoreInfo}
            onToggleSaved={onToggleSaved}
            rank={ranked ? index + 1 : undefined}
            saved={savedIds.includes(show.id)}
            resumeTarget={resumeTargets?.[String(show.slug || show.id)]}
            show={show}
          />
        ))}
      </div>
    </section>
  );
}