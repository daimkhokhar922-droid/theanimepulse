"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import ContentRow from "@/components/ContentRow";
import HeroBanner from "@/components/HeroBanner";
import SiteFrame from "@/components/SiteFrame";
import { CategoryShortcuts, ContinueWatchingRow, FeatureStrip, GenreShortcuts } from "@/components/HomeSections";
import ShowModal from "@/components/ShowModal";
import type { HomeCatalog, Show } from "@/types/show";

interface HomePageProps {
  catalog: HomeCatalog;
  backdrops?: string[];
}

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

export default function HomePage({ catalog, backdrops }: HomePageProps) {
  const shows = useMemo(() => {
    const allItems = [
      ...(catalog?.trending ?? []),
      ...(catalog?.movies ?? []),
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
  const searchResultsRef = useRef<HTMLDivElement | null>(null);

  const savedIds = useSyncExternalStore(
    subscribeSavedIds,
    readSavedIdsFromStorage,
    () => EMPTY_SAVED_IDS,
  );
  const [activeShow, setActiveShow] = useState<Show | null>(null);
  const [continueWatching, setContinueWatching] = useState<Show[]>([]);
  const [resumeTargets, setResumeTargets] = useState<
    Record<string, { seasonNumber: number; episodeNumber: number }>
  >({});
  const [progressTimes, setProgressTimes] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const showsBySlug = new Map(
        shows.map((show) => [String(show.slug || show.id), show] as const),
      );
      const latestBySlug = new Map<
        string,
        { show: Show; seasonNumber: number; episodeNumber: number; seconds: number }
      >();

      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key) continue;
        const match = /^streamo:progress:(.+):(\d+):(\d+)$/.exec(key);
        if (!match) continue;

        const progress = Number(window.localStorage.getItem(key));
        if (!Number.isFinite(progress) || progress <= 5) continue;

        const slug = match[1];
        const show = showsBySlug.get(slug);
        if (!show) continue;

        latestBySlug.set(slug, {
          show,
          seasonNumber: Number(match[2]),
          episodeNumber: Number(match[3]),
          seconds: progress,
        });
      }

      const entries = Array.from(latestBySlug.entries()).reverse();
      const nextTargets: Record<string, { seasonNumber: number; episodeNumber: number }> = {};
      const nextProgress: Record<string, number> = {};
      for (const [slug, item] of entries) {
        nextTargets[slug] = {
          seasonNumber: item.seasonNumber,
          episodeNumber: item.episodeNumber,
        };
        nextProgress[slug] = item.seconds;
      }

      setResumeTargets(nextTargets);
      setProgressTimes(nextProgress);
      setContinueWatching(entries.map(([, item]) => item.show));
    } catch {
      setContinueWatching([]);
      setResumeTargets({});
      setProgressTimes({});
    }
  }, [shows]);

  const toggleSaved = (show: Show) => {
    const targetId = String(show.id || show.slug || "");
    if (!targetId) return;
    const current = readSavedIdsFromStorage();
    const next = current.includes(targetId)
      ? current.filter((id) => id !== targetId)
      : [...current, targetId];
    writeSavedIdsToStorage(next);
  };

  const trimmedQuery = search.trim().toLowerCase();

  const filteredShows = useMemo(() => {
    return shows.filter((show) => {
      const genres = Array.isArray(show.genres) ? show.genres : [];
      const subs = Array.isArray(show.subtitles) ? show.subtitles.join(" ") : "";

      if (trimmedQuery) {
        const hay = `${show.title || ""} ${genres.join(" ")} ${show.type || ""} ${show.language || ""} ${show.year || ""} ${subs}`
          .toLowerCase();
        if (!hay.includes(trimmedQuery)) return false;
      }

      return true;
    });
  }, [shows, trimmedQuery]);

  const trending = catalog?.trending ?? [];
  const anime = catalog?.anime ?? [];
  const kdramas = catalog?.kdramas ?? [];
  const cartoons = catalog?.cartoons ?? [];
  const movies = catalog?.movies ?? [];

  const featured =
    [...shows].reverse().find((s) => s.featured) ??
    [...shows].reverse()[0] ??
    anime[0] ??
    trending[0] ??
    movies[0] ??
    kdramas[0] ??
    cartoons[0];

  const heroShows = useMemo(() => {
    const newestFirst = [...shows].reverse().sort(
      (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)),
    );

    const ordered: Show[] = [];
    const usedKeys = new Set<string>();

    if (Array.isArray(backdrops) && backdrops.length > 0) {
      const byBackdrop = new Map<string, Show>();
      for (const show of newestFirst) {
        const url = (show.bannerImage || show.posterImage || "").trim();
        if (url && !byBackdrop.has(url)) {
          byBackdrop.set(url, show);
        }
      }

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

    for (const show of newestFirst) {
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
      <SiteFrame className="home-shell" navbarProps={{ onSearchChange: setSearch, search }}>
        <main className="home-main">
          <section aria-live="polite" className="empty-library">
            <h1>Your library is empty</h1>
            <p>Only content you add will appear here.</p>
          </section>
        </main>
      </SiteFrame>
    );
  }

  const scrollToAllResults = () => {
    searchResultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <SiteFrame
      className="home-shell"
      navbarProps={{
        onSearchChange: setSearch,
        onSelectShow: setActiveShow,
        onViewAllResults: scrollToAllResults,
        results: filteredShows,
        search,
        totalMatches: filteredShows.length,
      }}
    >
      <main className="home-main">
        <HeroBanner onMoreInfo={setActiveShow} onToggleSaved={toggleSaved} savedIds={savedIds} shows={heroShows} />
        <CategoryShortcuts shows={shows} />
        <div className="browse-content">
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
        ) : (
          <>
            <ContentRow
              id="trending"
              eyebrow="The catalog, ranked by its current order"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              ranked
              savedIds={savedIds}
              shows={trending}
              title="Trending now"
              viewAllHref="/trending"
            />
            <ContinueWatchingRow onMoreInfo={setActiveShow} progressTimes={progressTimes} resumeTargets={resumeTargets} shows={continueWatching} />
            <ContentRow
              eyebrow="Sorted by release year in the catalog"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={[...shows].sort((a, b) => b.year - a.year).slice(0, 14)}
              title="New & hot releases"
              viewAllHref="/explore?sort=year"
            />
            <ContentRow
              id="my-list"
              eyebrow="Saved to this device"
              onMoreInfo={setActiveShow}
              onToggleSaved={toggleSaved}
              savedIds={savedIds}
              shows={shows.filter((show) =>
                savedIds.includes(String(show.id || show.slug || "")),
              )}
              title="My List"
              viewAllHref="/my-list"
            />
            <GenreShortcuts shows={shows} />
            <FeatureStrip />
          </>
        )}
        </div>
      </main>
      <ShowModal
        key={activeShow?.id ?? "closed"}
        onClose={() => setActiveShow(null)}
        onToggleSaved={toggleSaved}
        saved={activeShow ? savedIds.includes(String(activeShow.id || activeShow.slug || "")) : false}
        show={activeShow}
      />
    </SiteFrame>
  );
}