import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import SiteFrame from "@/components/SiteFrame";
import { shows } from "@/lib/catalog";

export function generateMetadata(): Metadata {
  const hasUpcomingTitles = shows.some((show) => show.status === "Upcoming");
  return {
    title: "Release Calendar",
    description: "Upcoming titles and release years from the catalog.",
    alternates: { canonical: "/calendar" },
    robots: { index: hasUpcomingTitles, follow: true, googleBot: { index: hasUpcomingTitles, follow: true } },
  };
}

export default function CalendarPage() {
  const upcoming = shows
    .filter((show) => show.status === "Upcoming")
    .sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));

  return (
    <SiteFrame>
      <main className="calendar-page">
        <header className="catalog-heading">
          <span className="section-kicker">THE MOVIES CLUB / RELEASES</span>
          <h1>Release Calendar</h1>
          <p>Upcoming titles grouped by the release year available in the catalog.</p>
        </header>
        {upcoming.length ? <div className="calendar-list">
          {upcoming.map((show) => (
            <Link className="calendar-item" href={`/title/${show.slug}`} key={show.id}>
              <span className="calendar-item-year"><CalendarDays size={17} />{show.year || "TBA"}</span>
              <span className="calendar-item-art" style={{ backgroundImage: `url("${show.posterImage || show.bannerImage}")` }} />
              <span className="calendar-item-copy"><b>{show.title}</b><small>{show.type.toUpperCase()} · {show.language} · {show.status}</small></span>
            </Link>
          ))}
        </div> : <div className="catalog-empty"><CalendarDays size={28} /><h2>No upcoming titles listed</h2><p>The catalog has no entries marked Upcoming right now.</p><Link href="/explore">Browse catalog</Link></div>}
      </main>
    </SiteFrame>
  );
}