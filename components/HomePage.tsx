"use client";

import { ArrowUpRight } from "lucide-react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import ContentRow from "@/components/ContentRow";
import ClubSidebar from "@/components/ClubSidebar";
import HeroBanner from "@/components/HeroBanner";
import Navbar from "@/components/Navbar";
import ShowModal from "@/components/ShowModal";
import type { HomeCatalog, Show } from "@/types/show";

interface HomePageProps {
  catalog: HomeCatalog;
  backdrops?: string[];
}

type CategoryFilter = "all" | "anime" | "kdrama" | "movies" | "cartoons";
type ResumeTarget = { seasonNumber: number; episodeNumber: number };
type ResumeSnapshotEntry = [key: string, value: string | null];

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
const RESUME_CHANGE_EVENT = "tmc-resume-progress-change";
const RESUME_PROGRESS_KEY_PATTERN = /^streamo:progress:(.+):(\d+):(\d+)$/;
const EMPTY_SAVED_IDS: string[] = [];
const EMPTY_RESUME_SNAPSHOT = "[]";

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

    const parsed: unknown = JSON.parse(raw);
    cachedParsedList = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_SAVED_IDS;

    return cachedParsedList;
  } catch {
    try {
      window.localStorage.removeItem(MY_LIST_STORAGE_KEY);
    } catch {
      // Ignore storage errors (for example, disabled storage or privacy mode).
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

  window.addEventListener("storage", handleStorage);
  window.addEventListener(MY_LIST_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(MY_LIST_EVENT, onStoreChange);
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
    // Ignore storage quota and privacy-mode errors.
  }
}

/**
 * useSyncExternalStore requires a snapshot whose value stays identical until
 * the external store changes. A JSON string is used because strings compare
 * by value and are stable across repeated getSnapshot calls.
 */
function getResumeSnapshot(): string {
  if (typeof window === "undefined") return EMPTY_RESUME_SNAPSHOT;

  try {
    const entries: ResumeSnapshotEntry[] = [];

    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !RESUME_PROGRESS_KEY_PATTERN.test(key)) continue;

      entries.push([key, window.localStorage.getItem(key)]);
    }

    return JSON.stringify(entries);
  } catch {
    return EMPTY_RESUME_SNAPSHOT;
  }
}

function subscribeResume(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      (event.key !== null && event.key.startsWith("streamo:progress:"))
    ) {
      onStoreChange();
    }
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("focus", onStoreChange);
  window.addEventListener(RESUME_CHANGE_EVENT, onStoreChange);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("focus", onStoreChange);
    window.removeEventListener(RESUME_CHANGE_EVENT, onStoreChange);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}

function getShowIdentity(show: Show): string {
  const primaryId = String(show.id || show.slug || "").trim();
  if (primaryId) return primaryId.toLowerCase();

  return [show.title, show.year, show.type, show.language]
    .map((part) => String(part ?? "").trim().toLowerCase())
    .join("|");
}

function uniqueShows(items: readonly Show[] | null | undefined): Show[] {
  const seen = new Set<string>();

  return (items ?? []).filter((show) => {
    if (!show) return false;

    const identity = getShowIdentity(show);
    if (!identity || seen.has(identity)) return false;

    seen.add(identity);
    return true;
  });
}

function matchesCategory(show: Show, category: CategoryFilter): boolean {
  if (category === "all") return true;

  const rawType = String(show.type || "").trim().toLowerCase();
  const genres = Array.isArray(show.genres)
    ? show.genres.map((genre) => String(genre).trim().toLowerCase())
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
    ];

    return uniqueShows(allItems);
  }, [catalog]);

  const trending = useMemo(() => uniqueShows(catalog?.trending), [catalog]);
  const anime = useMemo(() => uniqueShows(catalog?.anime), [catalog]);
  const kdramas = useMemo(() => uniqueShows(catalog?.kdramas), [catalog]);
  const cartoons = useMemo(() => uniqueShows(catalog?.cartoons), [catalog]);
  const movies = useMemo(() => uniqueShows(catalog?.movies), [catalog]);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("all");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [activeShow, setActiveShow] = useState<Show | null>(null);
  const searchResultsRef = useRef<HTMLDivElement | null>(null);

  const savedIds = useSyncExternalStore(
    subscribeSavedIds,
    readSavedIdsFromStorage,
    () => EMPTY_SAVED_IDS,
  );

  const resumeSnapshot = useSyncExternalStore(
    subscribeResume,
    getResumeSnapshot,
    () => EMPTY_RESUME_SNAPSHOT,
  );

  const { continueWatching, resumeTargets } = useMemo(() => {
    const emptyResult = {
      continueWatching: [] as Show[],
      resumeTargets: {} as Record<string, ResumeTarget>,
    };

    try {
      const parsedSnapshot: unknown = JSON.parse(resumeSnapshot);
      if (!Array.isArray(parsedSnapshot)) return emptyResult;

      const showsBySlug = new Map<string, Show>();
      for (const show of shows) {
        const slug = String(show.slug || show.id || "").trim();
        if (slug) showsBySlug.set(slug, show);
      }

      const latestBySlug = new Map<
        string,
        { show: Show; seasonNumber: number; episodeNumber: number }
      >();

      for (const entry of parsedSnapshot) {
        if (!Array.isArray(entry) || typeof entry[0] !== "string") continue;

        const key = entry[0];
        const rawProgress = entry[1];
        const match = RESUME_PROGRESS_KEY_PATTERN.exec(key);
        if (!match) continue;

        const progress = Number(rawProgress);
        if (!Number.isFinite(progress) || progress <= 5) continue;

        const slug = match[1];
        const show = showsBySlug.get(slug);
        if (!show) continue;

        latestBySlug.set(slug, {
          show,
          seasonNumber: Number(match[2]),
          episodeNumber: Number(match[3]),
        });
      }

      const entries = Array.from(latestBySlug.entries()).reverse();
      const nextTargets: Record<string, ResumeTarget> = {};

      for (const [slug, item] of entries) {
        nextTargets[slug] = {
          seasonNumber: item.seasonNumber,
          episodeNumber: item.episodeNumber,
        };
      }

      return {
        continueWatching: entries.map(([, item]) => item.show),
        resumeTargets: nextTargets,
      };
    } catch {
      return emptyResult;
    }
  }, [resumeSnapshot, shows]);

  const toggleSaved = (show: Show) => {
    const targetId = String(show.id || show.slug || "").trim();
    if (!targetId) return;

    const current = readSavedIdsFromStorage();
    const next = current.includes(targetId)
      ? current.filter((id) => id !== targetId)
      : [...current, targetId];

    writeSavedIdsToStorage(next);
  };

  const genreOptions = useMemo(() => {
    const genres = new Set<string>();

    for (const show of shows) {
      for (const genre of show.genres ?? []) {
        const value = String(genre).trim();
        if (value) genres.add(value);
      }
    }

    return ["all", ...Array.from(genres).sort()];
  }, [shows]);

  const statusOptions = useMemo(() => {
    const statuses = new Set<string>();

    for (const show of shows) {
      const status = String(show.status ?? "").trim();
      if (status) statuses.add(status);
    }

    return ["all", ...Array.from(statuses)];
  }, [shows]);

  const trimmedQuery = search.trim().toLowerCase();

  const filteredShows = useMemo(() => {
    return shows.filter((show) => {
      const genres = Array.isArray(show.genres) ? show.genres : [];
      const subtitles = Array.isArray(show.subtitles) ? show.subtitles.join(" ") : "";

      if (trimmedQuery) {
        const haystack = `${show.title || ""} ${genres.join(" ")} ${show.type || ""} ${show.language || ""} ${show.year || ""} ${subtitles}`.toLowerCase();
        if (!haystack.includes(trimmedQuery)) return false;
      }

      if (selectedGenre !== "all") {
        const hasGenre = genres.some(
          (genre) => String(genre).trim().toLowerCase() === selectedGenre.toLowerCase(),
        );
        if (!hasGenre) return false;
      }

      if (
        selectedStatus !== "all" &&
        String(show.status || "").toLowerCase() !== selectedStatus.toLowerCase()
      ) {
        return false;
      }

      return true;
    });
  }, [shows, trimmedQuery, selectedGenre, selectedStatus]);

  const categoryFilteredShows = useMemo(
    () => filteredShows.filter((show) => matchesCategory(show, selectedCategory)),
    [filteredShows, selectedCategory],
  );

  const featured =
    [...shows].reverse().find((show) => show.featured) ??
    [...shows].reverse()[0] ??
    anime[0] ??
    trending[0] ??
    movies[0] ??
    kdramas[0] ??
    cartoons[0];

  const heroShows = useMemo(() => {
    const newestFirst = [...shows]
      .reverse()
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));

    const ordered: Show[] = [];
    const usedKeys = new Set<string>();

    if (Array.isArray(backdrops) && backdrops.length > 0) {
      const byBackdrop = new Map<string, Show>();

      for (const show of newestFirst) {
        const imageUrl = (show.bannerImage || show.posterImage || "").trim();
        if (imageUrl && !byBackdrop.has(imageUrl)) {
          byBackdrop.set(imageUrl, show);
        }
      }

      for (const rawUrl of backdrops.slice(0, MAX_HERO_BACKDROPS)) {
        const matched = byBackdrop.get(String(rawUrl || "").trim());
        if (!matched) continue;

        const key = getShowIdentity(matched);
        if (usedKeys.has(key)) continue;

        usedKeys.add(key);
        ordered.push(matched);
        if (ordered.length >= MAX_HERO_BACKDROPS) return ordered;
      }
    }

    for (const show of newestFirst) {
      if (ordered.length >= MAX_HERO_BACKDROPS) break;

      const key = getShowIdentity(show);
      if (usedKeys.has(key)) continue;

      usedKeys.add(key);
      ordered.push(show);
    }

    return ordered;
  }, [shows, backdrops]);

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

  if (!featured) {
    return (
      <main className="site-shell home-shell">
        <ClubSidebar />
        <Navbar onSearchChange={setSearch} search={search} />
        <section aria-live="polite" className="empty-library">
          <h1>Your library is empty</h1>
          <p>Only content you add will appear here.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="site-shell home-shell">
      <ClubSidebar />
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
        {continueWatching.length > 0 && (
          <ContentRow
            id="continue-watching"
            eyebrow="Pick up where you left off"
            onMoreInfo={setActiveShow}
            onToggleSaved={toggleSaved}
            resumeTargets={resumeTargets}
            savedIds={savedIds}
            shows={continueWatching}
            title="Continue watching"
          />
        )}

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
              onChange={(event) => setSelectedGenre(event.target.value)}
              value={selectedGenre}
            >
              {genreOptions.map((genre) => (
                <option key={genre} value={genre}>
                  {genre === "all" ? "All Genres" : genre}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              className="filter-select"
              onChange={(event) => setSelectedStatus(event.target.value)}
              value={selectedStatus}
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status === "all" ? "All Status" : status}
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
              eyebrow="Fresh picks from the library"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={[...shows].sort((a, b) => b.year - a.year).slice(0, 14)}
              title="New & hot releases"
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
                (Array.isArray(show.genres) ? show.genres : []).some((genre) =>
                  ["action", "adventure"].includes(String(genre).trim().toLowerCase()),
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
          <span>The Movies Club</span>
          <b>Find your next favorite.</b>
          <ArrowUpRight size={21} />
        </a>
      </div>

      <footer className="site-footer">
        <div className="footer-brand">
          <span className="brand-name">
            <b>THE</b> MOVIES <strong>CLUB</strong>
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
          <span>© 2026 The Movies Club</span>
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
