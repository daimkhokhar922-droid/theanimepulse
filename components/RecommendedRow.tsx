"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { getWatchUrl } from "@/lib/catalog";
import { SMART_MOVIE_LINK } from "@/lib/external-links";
import ShowScore from "@/components/ShowScore";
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
  const router = useRouter();
  if (!shows || shows.length === 0) return null;

  return (
    <section aria-labelledby="recommended-heading" className="watch-recommendations" id="recommended">
      <div className="recommendations-heading">
        <div className="recommendations-heading-copy">
          <span className="section-kicker">{eyebrow}</span>
          <h2 id="recommended-heading">{title}</h2>
        </div>
        <span className="recommendation-count">{shows.length} titles</span>
      </div>

      <div className="recommendation-grid">
        {shows.map((show) => {
          const poster = (show.posterImage || show.bannerImage || "").trim();
          const href = getWatchUrl(show);
          const displayTitle = cleanDisplayTitle(show.title);
          const cardContent = (
            <>
              {poster ? (
                <img
                  alt={displayTitle}
                  className="recommendation-poster"
                  loading="lazy"
                  src={poster}
                />
              ) : (
                <div aria-hidden="true" className="recommendation-poster is-placeholder" />
              )}
              <div className="recommendation-card-meta">
                <strong>{displayTitle}</strong>
                <div className="recommendation-card-subline">
                  <span>{show.year ? `${show.year} · ` : ""}{show.language}</span>
                  <ShowScore compact score={show.score} />
                </div>
              </div>
            </>
          );

          return show.type === "movie" ? (
            <a
              aria-label={`Watch ${displayTitle}`}
              className="recommendation-card"
              href={SMART_MOVIE_LINK}
              key={show.id || show.slug}
              onClick={() => router.push(href)}
              rel="noopener noreferrer"
              target="_blank"
            >
              {cardContent}
            </a>
          ) : (
            <Link className="recommendation-card" href={href} key={show.id || show.slug}>
              {cardContent}
            </Link>
          );
        })}
      </div>
    </section>
  );
}