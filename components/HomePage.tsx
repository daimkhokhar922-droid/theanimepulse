"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import ContentRow from "@/components/ContentRow";
import HeroBanner from "@/components/HeroBanner";
import Navbar from "@/components/Navbar";
import ShowModal from "@/components/ShowModal";
import type { HomeCatalog, Show } from "@/types/show";

interface HomePageProps {
  catalog: HomeCatalog;
}

const MAX_HERO_BACKDROPS = 10;

function getLatestHeroShows(items: Show[], limit = MAX_HERO_BACKDROPS): Show[] {
  // Agar aap shows.json mein naya content end (bottom) mein add karte hain toh reverse() naye item ko pehle layega.
  // Agar naya content top par add karte hain toh [...items] use karein.
  const orderedItems = [...items].reverse();
  const seenBackdrops = new Set<string>();
  const heroShows: Show[] = [];

  for (const show of orderedItems) {
    const backdropKey = (show.bannerImage || show.posterImage || "").trim();
    if (!backdropKey || seenBackdrops.has(backdropKey)) continue;

    seenBackdrops.add(backdropKey);
    heroShows.push(show);

    if (heroShows.length >= limit) break;
  }

  return heroShows;
}

export default function HomePage({ catalog }: HomePageProps) {
  const shows = Array.from(
    new Map(
      [
        ...catalog.trending,
        ...catalog.anime,
        ...catalog.kdramas,
        ...catalog.cartoons,
        ...catalog.movies,
      ].map((show) => [show.id, show]),
    ).values(),
  );
  const [search, setSearch] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = window.localStorage.getItem("tap-my-list");
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      window.localStorage.removeItem("tap-my-list");
      return [];
    }
  });
  const [activeShow, setActiveShow] = useState<Show | null>(null);

  const toggleSaved = (show: Show) => {
    setSavedIds((current) => {
      const next = current.includes(show.id)
        ? current.filter((id) => id !== show.id)
        : [...current, show.id];
      window.localStorage.setItem("tap-my-list", JSON.stringify(next));
      return next;
    });
  };

  const filteredShows = shows.filter((show) =>
    `${show.title} ${show.genres.join(" ")} ${show.type}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const featured = catalog.anime[0] ?? catalog.trending[0] ?? shows[0];
  const heroShows = getLatestHeroShows(shows, MAX_HERO_BACKDROPS);

  if (!featured) {
    return (
      <main className="site-shell">
        <Navbar onSearchChange={setSearch} search={search} />
        <section aria-live="polite" className="empty-library">
          <h1>Your library is empty</h1>
          <p>Only content you add will appear here.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="site-shell">
      <Navbar onSearchChange={setSearch} search={search} />
      <HeroBanner onMoreInfo={setActiveShow} shows={heroShows} />
      <div className="browse-content">
        {search.trim() ? (
          <ContentRow
            eyebrow="SEARCH RESULTS"
            onMoreInfo={setActiveShow}
            onToggleSaved={toggleSaved}
            savedIds={savedIds}
            shows={filteredShows}
            title={`Matches for “${search.trim()}”`}
          />
        ) : (
          <>
            <ContentRow
              id="trending"
              eyebrow="What everyone is watching on The Pulse"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={catalog.trending}
              title="Trending now"
            />
            <ContentRow
              id="anime"
              eyebrow="The series that turn first-timers into fans"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={catalog.anime}
              title="Anime spotlight"
            />
            <ContentRow
              id="kdramas"
              eyebrow="Slow burns, big feelings, perfect endings"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={catalog.kdramas}
              title="K-Dramas everyone’s talking about"
            />
            <ContentRow
              id="movies"
              eyebrow="Two hours, one unforgettable story"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={catalog.movies}
              title="Movie night"
            />
            <ContentRow
              id="cartoons"
              eyebrow="Safe, colorful adventures for little viewers"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={catalog.cartoons}
              title="Cartoons"
            />
            <ContentRow
              eyebrow="Sword fights, sky-high stakes, impossible odds"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={shows.filter(
                (show) => show.genres.includes("Action") || show.genres.includes("Adventure"),
              )}
              title="Action & adventure"
            />
            <ContentRow
              id="my-list"
              eyebrow="Your personal collection"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={shows.filter((show) => savedIds.includes(show.id))}
              title="My List"
            />
          </>
        )}
        <a className="collection-link" href="#trending">
          <span>THE ANIME PULSE</span>
          <b>Find your next favorite.</b>
          <ArrowUpRight size={21} />
        </a>
      </div>
      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-name">
            <b>THE</b> ANIME <strong>PULSE</strong>
          </span>
          <p>Your next favorite anime, K-drama and movie starts here.</p>
        </div>
        <div className="footer-links">
          <b>BROWSE</b>
          <a href="#anime">Anime</a>
          <a href="#kdramas">K-Dramas</a>
          <a href="#cartoons">Cartoons</a>
          <a href="#movies">Movies</a>
        </div>
        <div className="footer-links">
          <b>YOUR ACCOUNT</b>
          <a href="#my-list">My List</a>
          <a href="#trending">Search</a>
        </div>
        <div className="footer-meta">
          <span>© 2026 THE ANIME PULSE</span>
          <a href="mailto:hello@theanimepulse.vercel.app">CONTACT</a>
          <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
        </div>
      </footer>
      <ShowModal
        key={activeShow?.id ?? "closed"}
        onClose={() => setActiveShow(null)}
        onToggleSaved={toggleSaved}
        saved={activeShow ? savedIds.includes(activeShow.id) : false}
        show={activeShow}
      />
    </main>
  );
}