"use client";

import { ArrowUpRight } from "lucide-react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import ContentRow from "@/components/ContentRow";
import HeroBanner from "@/components/HeroBanner";
import Navbar from "@/components/Navbar";
import ShowModal from "@/components/ShowModal";
import type { HomeCatalog, Show } from "@/types/show";

interface HomePageProps {
  catalog: HomeCatalog;
  backdrops?: string[];
}

type CategoryFilter = "all" | "anime" | "kdrama" | "movies" | "cartoons";

const CATEGORY_TABS: { key: CategoryFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "anime", label: "Anime" },
  { key: "kdrama", label: "K-Drama" },
  { key: "movies", label: "Movies" },
  { key: "cartoons", label: "Cartoons" },
];

const MAX_HERO_BACKDROPS = 10;
const MY_LIST_STORAGE_KEY = "tap-my-list";
const MY_LIST_EVENT = "tap-my-list-change";
const EMPTY_SAVED_IDS: string[] = [];

let cachedRawList: string | null = null;
let cachedParsedList: string[] = EMPTY_SAVED_IDS;

function readSavedIdsFromStorage(): string[] {
  if (typeof window === "undefined") return EMPTY_SAVED_IDS;
  try {
    const raw = window.localStorage.getItem(MY_LIST_STORAGE_KEY);
    if (raw === cachedRawList) return cachedParsedList;

    cachedRawList = raw;
    if (!raw) {
      cachedParsedList = EMPTY_SAVED_IDS;
      return cachedParsedList;
    }

    const parsed = JSON.parse(raw);
    cachedParsedList = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_SAVED_IDS;
    return cachedParsedList;
  } catch {
    try {
      window.localStorage.removeItem(MY_LIST_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    cachedRawList = null;
    cachedParsedList = EMPTY_SAVED_IDS;
    return cachedParsedList;
  }
}

function subscribeSavedIds(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MY_LIST_STORAGE_KEY) {
      onStoreChange();
    }
  };

  const handleCustomChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(MY_LIST_EVENT, handleCustomChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(MY_LIST_EVENT, handleCustomChange);
  };
}

function writeSavedIdsToStorage(nextIds: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(nextIds);
    window.localStorage.setItem(MY_LIST_STORAGE_KEY, serialized);
    cachedRawList = serialized;
    cachedParsedList = nextIds;
    window.dispatchEvent(new Event(MY_LIST_EVENT));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function matchesCategory(show: Show, category: CategoryFilter): boolean {
  if (category === "all") return true;
  const rawType = String(show.type || show.kind || "").trim().toLowerCase();
  const genres = Array.isArray(show.genres)
    ? show.genres.map((g) => String(g).trim().toLowerCase())
    : [];

  if (category === "anime") {
    return rawType === "anime" || genres.includes("anime");
  }
  if (category === "kdrama") {
    return (
      ["kdrama", "k-drama", "k-dramas", "kdramas"].includes(rawType) ||
      genres.includes("k-drama")
    );
  }
  if (category === "movies") {
    return ["movie", "movies", "film"].includes(rawType) || genres.includes("movie");
  }
  if (category === "cartoons") {
    return ["cartoon", "cartoons", "animation", "kids"].includes(rawType);
  }
  return true;
}

export default function HomePage({ catalog, backdrops }: HomePageProps) {
  const shows = useMemo(() => {
    const allItems = [
      ...(catalog?.movies ?? []),
      ...(catalog?.trending ?? []),
      ...(catalog?.anime ?? []),
      ...(catalog?.kdramas ?? []),
      ...(catalog?.cartoons ?? []),
    ].filter((show): show is Show => Boolean(show));

    const uniqueMap = new Map<string, Show>();
    allItems.forEach((show, idx) => {
      const key = String(show.id || show.slug || `${show.title || "item"}-${idx}`);
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, show);
      }
    });

    return Array.from(uniqueMap.values());
  }, [catalog]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("all");
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const searchResultsRef = useRef<HTMLDivElement | null>(null);

  const savedIds = useSyncExternalStore(
    subscribeSavedIds,
    readSavedIdsFromStorage,
    () => EMPTY_SAVED_IDS,
  );
  const [activeShow, setActiveShow] = useState<Show | null>(null);

  const toggleSaved = (show: Show) => {
    const targetId = String(show.id || show.slug || "");
    if (!targetId) return;
    const current = readSavedIdsFromStorage();
    const next = current.includes(targetId)
      ? current.filter((id) => id !== targetId)
      : [...current, targetId];
    writeSavedIdsToStorage(next);
  };

  const genreOptions = useMemo(() => {
    const set = new Set<string>();
    for (const show of shows) {
      for (const g of show.genres ?? []) {
        if (g) set.add(String(g).trim());
      }
    }
    return ["all", ...Array.from(set).sort()];
  }, [shows]);

  const statusOptions = useMemo(() => {
    const set = new Set<string>();
    for (const show of shows) {
      if (show.status) set.add(String(show.status).trim());
    }
    return ["all", ...Array.from(set)];
  }, [shows]);

  const trimmedQuery = search.trim().toLowerCase();

  const filteredShows = useMemo(() => {
    return shows.filter((show) => {
      const genres = Array.isArray(show.genres) ? show.genres : [];
      const subs = Array.isArray(show.subtitles) ? show.subtitles.join(" ") : "";

      if (trimmedQuery) {
        const hay = `${show.title || ""} ${genres.join(" ")} ${show.type || show.kind || ""} ${show.language || ""} ${show.year || ""} ${subs}`
          .toLowerCase();
        if (!hay.includes(trimmedQuery)) return false;
      }

      if (selectedGenre !== "all") {
        const matchGenre = genres.some(
          (g) => String(g).trim().toLowerCase() === selectedGenre.toLowerCase(),
        );
        if (!matchGenre) return false;
      }

      if (selectedStatus !== "all") {
        if (String(show.status || "").toLowerCase() !== selectedStatus.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [shows, trimmedQuery, selectedGenre, selectedStatus]);

  const trending = catalog?.trending ?? [];
  const anime = catalog?.anime ?? [];
  const kdramas = catalog?.kdramas ?? [];
  const cartoons = catalog?.cartoons ?? [];
  const movies = catalog?.movies ?? [];

  const categoryFilteredShows = useMemo(() => {
    const base =
      selectedCategory === "all"
        ? filteredShows
        : selectedCategory === "anime" && anime.length > 0
          ? anime
          : selectedCategory === "kdrama" && kdramas.length > 0
            ? kdramas
            : selectedCategory === "movies" && movies.length > 0
              ? movies
              : selectedCategory === "cartoons" && cartoons.length > 0
                ? cartoons
                : shows.filter((show) => matchesCategory(show, selectedCategory));

    return base.filter((show) => {
      if (selectedGenre !== "all") {
        const ok = (show.genres ?? []).some(
          (g) => String(g).trim().toLowerCase() === selectedGenre.toLowerCase(),
        );
        if (!ok) return false;
      }
      if (selectedStatus !== "all") {
        if (String(show.status || "").toLowerCase() !== selectedStatus.toLowerCase()) {
          return false;
        }
      }
      return true;
    });
  }, [
    selectedCategory,
    filteredShows,
    shows,
    anime,
    kdramas,
    movies,
    cartoons,
    selectedGenre,
    selectedStatus,
  ]);

  const featured =
    shows.find((s) => s.featured) ??
    anime[0] ??
    trending[0] ??
    movies[0] ??
    kdramas[0] ??
    cartoons[0] ??
    shows[0];

  const heroShows = useMemo(() => {
    const featuredFirst = [...shows].sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)),
    );

    const byBackdrop = new Map<string, Show>();
    for (const show of featuredFirst) {
      const url = (
        show.bannerImage ||
        show.Backdrop ||
        show.posterImage ||
        show.poster ||
        show.Poster ||
        ""
      ).trim();
      if (url && !byBackdrop.has(url)) {
        byBackdrop.set(url, show);
      }
    }

    const ordered: Show[] = [];
    const usedKeys = new Set<string>();

    if (Array.isArray(backdrops) && backdrops.length > 0) {
      for (const rawUrl of backdrops.slice(0, MAX_HERO_BACKDROPS)) {
        const matched = byBackdrop.get(String(rawUrl || "").trim());
        if (matched) {
          const key = String(matched.id || matched.slug || matched.title);
          if (!usedKeys.has(key)) {
            usedKeys.add(key);
            ordered.push(matched);
            if (ordered.length >= MAX_HERO_BACKDROPS) return ordered;
          }
        }
      }
    }

    for (const show of featuredFirst) {
      if (ordered.length >= MAX_HERO_BACKDROPS) break;
      const key = String(show.id || show.slug || show.title);
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      ordered.push(show);
    }

    return ordered;
  }, [shows, backdrops]);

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

  const activeCategoryLabel =
    CATEGORY_TABS.find((tab) => tab.key === selectedCategory)?.label ?? "All";

  const hasExtraFilters =
    Boolean(trimmedQuery) ||
    selectedCategory !== "all" ||
    selectedGenre !== "all" ||
    selectedStatus !== "all";

  const scrollToAllResults = () => {
    searchResultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="site-shell">
      <Navbar
        onSearchChange={setSearch}
        onSelectShow={setActiveShow}
        onViewAllResults={scrollToAllResults}
        results={filteredShows}
        search={search}
        totalMatches={filteredShows.length}
      />
      <HeroBanner onMoreInfo={setActiveShow} shows={heroShows} />
      <div className="browse-content">
        <div className="filter-toolbar">
          {!trimmedQuery && (
            <div aria-label="Filter by category" className="category-pills" role="tablist">
              {CATEGORY_TABS.map((tab) => {
                const isActive = selectedCategory === tab.key;
                return (
                  <button
                    aria-selected={isActive}
                    className={`category-pill ${isActive ? "is-active" : ""}`}
                    key={tab.key}
                    onClick={() => setSelectedCategory(tab.key)}
                    role="tab"
                    type="button"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="meta-filters">
            <select
              aria-label="Filter by genre"
              className="filter-select"
              onChange={(e) => setSelectedGenre(e.target.value)}
              value={selectedGenre}
            >
              {genreOptions.map((g) => (
                <option key={g} value={g}>
                  {g === "all" ? "All Genres" : g}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              className="filter-select"
              onChange={(e) => setSelectedStatus(e.target.value)}
              value={selectedStatus}
            >
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st === "all" ? "All Status" : st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {trimmedQuery ? (
          <div ref={searchResultsRef}>
            <ContentRow
              eyebrow="SEARCH RESULTS"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={filteredShows}
              title={`Matches for “${search.trim()}”`}
            />
          </div>
        ) : hasExtraFilters ? (
          <ContentRow
            eyebrow={`Filtered: ${activeCategoryLabel}${selectedGenre !== "all" ? ` · ${selectedGenre}` : ""}${selectedStatus !== "all" ? ` · ${selectedStatus}` : ""}`}
            onMoreInfo={setActiveShow}
            onToggleSaved={toggleSaved}
            savedIds={savedIds}
            shows={categoryFilteredShows}
            title={activeCategoryLabel}
          />
        ) : (
          <>
            <ContentRow
              id="trending"
              eyebrow="What everyone is watching on The Pulse"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={trending}
              title="Trending now"
            />
            <ContentRow
              id="anime"
              eyebrow="The series that turn first-timers into fans"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={anime}
              title="Anime spotlight"
            />
            <ContentRow
              id="kdramas"
              eyebrow="Slow burns, big feelings, perfect endings"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={kdramas}
              title="K-Dramas everyone’s talking about"
            />
            <ContentRow
              id="movies"
              eyebrow="Two hours, one unforgettable story"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={movies}
              title="Movie night"
            />
            <ContentRow
              id="cartoons"
              eyebrow="Safe, colorful adventures for little viewers"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={cartoons}
              title="Cartoons"
            />
            <ContentRow
              eyebrow="Sword fights, sky-high stakes, impossible odds"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={shows.filter((show) =>
                (Array.isArray(show.genres) ? show.genres : []).some((g) =>
                  ["action", "adventure"].includes(String(g).trim().toLowerCase()),
                ),
              )}
              title="Action & adventure"
            />
            <ContentRow
              id="my-list"
              eyebrow="Your personal collection"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={shows.filter((show) =>
                savedIds.includes(String(show.id || show.slug || "")),
              )}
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
        saved={activeShow ? savedIds.includes(String(activeShow.id || activeShow.slug || "")) : false}
        show={activeShow}
      />
    </main>
  );
}