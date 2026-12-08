"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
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
}

export default function ContentRow({ id, title, eyebrow, shows, savedIds, onToggleSaved, onMoreInfo }: ContentRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (shows.length === 0) return null;

  const scroll = (direction: -1 | 1) => {
    trackRef.current?.scrollBy({ left: direction * trackRef.current.clientWidth * 0.78, behavior: "smooth" });
  };

  return (
    <section className="content-row" id={id}>
      <div className="row-heading">
        <div>
          <h2>{title}</h2>
          {eyebrow && <span className="row-eyebrow">{eyebrow}</span>}
        </div>
        <div className="row-controls">
          <span className="row-count">{String(shows.length).padStart(2, "0")} TITLES</span>
          <button aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)} type="button"><ChevronLeft size={17} /></button>
          <button aria-label={`Scroll ${title} right`} onClick={() => scroll(1)} type="button"><ChevronRight size={17} /></button>
        </div>
      </div>
      <div className="row-track" ref={trackRef}>
        {shows.map((show) => (
          <ShowCard key={show.id} onMoreInfo={onMoreInfo} onToggleSaved={onToggleSaved} saved={savedIds.includes(show.id)} show={show} />
        ))}
      </div>
    </section>
  );
}