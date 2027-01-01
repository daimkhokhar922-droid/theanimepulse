"use client";

import { RotateCcw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ShowCard from "@/components/ShowCard";
import type { Show } from "@/types/show";

interface CatalogBrowserProps {
  shows: Show[];
  title: string;
  description?: string;
  initialType?: string;
  initialGenre?: string;
  initialYear?: string;
  initialLanguage?: string;
  initialQuery?: string;
  initialSort?: string;
  onlySaved?: boolean;
}

const LIST_KEY = "tap-my-list";
const LIST_EVENT = "tap-my-list-change";

function getScore(show: Show): number {
  const score = Number.parseFloat(show.score);
  return Number.isFinite(score) ? score : -1;
}

function getSavedIds(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export default function CatalogBrowser({
  shows,
  title,
  description,
  initialType = "all",
  initialGenre = "all",
  initialYear = "all",
  initialLanguage = "all",
  initialQuery = "",
  initialSort = "catalog",
  onlySaved = false,
}: CatalogBrowserProps) {
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [genre, setGenre] = useState(initialGenre);
  const [year, setYear] = useState(initialYear);
  const [language, setLanguage] = useState(initialLanguage);
  const [minimumScore, setMinimumScore] = useState("all");
  const [sort, setSort] = useState(initialSort);

  useEffect(() => {
    const sync = () => setSavedIds(getSavedIds());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(LIST_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(LIST_EVENT, sync);
    };
  }, []);

  const options = useMemo(() => ({
    genres: Array.from(new Set(shows.flatMap((show) => show.genres))).filter(Boolean).sort(),
    years: Array.from(new Set(shows.map((show) => show.year).filter((value) => value > 0))).sort((a, b) => b - a),
    languages: Array.from(new Set(shows.map((show) => show.language).filter(Boolean))).sort(),
  }), [shows]);

  const filteredShows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const result = shows.filter((show) => {
      const id = String(show.id || show.slug);
      if (onlySaved && !savedIds.includes(id)) return false;
      if (type !== "all" && show.type !== type) return false;
      if (genre !== "all" && !show.genres.some((value) => value.toLowerCase() === genre.toLowerCase())) return false;
      if (year !== "all" && String(show.year) !== year) return false;
      if (language !== "all" && show.language !== language) return false;
      if (minimumScore !== "all" && getScore(show) < Number(minimumScore)) return false;
      if (normalizedQuery) {
        const searchable = `${show.title} ${show.description} ${show.genres.join(" ")} ${show.type} ${show.language} ${show.year} ${show.status || ""}`.toLowerCase();
        if (!searchable.includes(normalizedQuery)) return false;
      }
      return true;
    });

    if (sort === "year") result.sort((a, b) => b.year - a.year);
    if (sort === "score") result.sort((a, b) => getScore(b) - getScore(a));
    if (sort === "title") result.sort((a, b) => a.title.localeCompare(b.title));
    return result;
  }, [shows, savedIds, onlySaved, type, genre, year, language, minimumScore, query, sort]);

  const toggleSaved = (show: Show) => {
    const id = String(show.id || show.slug);
    const next = savedIds.includes(id) ? savedIds.filter((value) => value !== id) : [...savedIds, id];
    try {
      localStorage.setItem(LIST_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(LIST_EVENT));
      setSavedIds(next);
    } catch {
      setSavedIds(next);
    }
  };

  const clearFilters = () => {
    setQuery("");
    setType("all");
    setGenre("all");
    setYear("all");
    setLanguage("all");
    setMinimumScore("all");
    setSort("catalog");
  };

  const activeFilterCount = [
    type !== "all",
    genre !== "all",
    year !== "all",
    language !== "all",
    minimumScore !== "all",
    Boolean(query.trim()),
  ].filter(Boolean).length;

  return (
    <main className="catalog-page">
      <header className="catalog-heading" id="genres">
        <span className="section-kicker">THE MOVIES CLUB / LIBRARY</span>
        <h1>{title}</h1>
        <p>{description || "Browse the titles in the current catalog."}</p>
      </header>

      <section aria-label="Catalog filters" className="catalog-filter-panel">
        <label className="catalog-search">
          <Search aria-hidden="true" size={17} />
          <span className="visually-hidden">Search this catalog</span>
          <input onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, genres, languages..." value={query} />
        </label>
        <div className="catalog-filter-grid">
          <label><span>Type</span><select onChange={(event) => setType(event.target.value)} value={type}>
            <option value="all">All types</option><option value="anime">Anime</option><option value="kdrama">K-Drama</option><option value="movie">Movies</option><option value="cartoon">Cartoons</option><option value="series">Series</option>
          </select></label>
          <label><span>Genre</span><select onChange={(event) => setGenre(event.target.value)} value={genre}><option value="all">All genres</option>{options.genres.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label><span>Year</span><select onChange={(event) => setYear(event.target.value)} value={year}><option value="all">Any year</option>{options.years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label><span>Language</span><select onChange={(event) => setLanguage(event.target.value)} value={language}><option value="all">Any language</option>{options.languages.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label><span>Minimum score</span><select onChange={(event) => setMinimumScore(event.target.value)} value={minimumScore}><option value="all">Any score</option><option value="6">6.0+</option><option value="7">7.0+</option><option value="8">8.0+</option><option value="9">9.0+</option></select></label>
          <label><span>Sort by</span><select onChange={(event) => setSort(event.target.value)} value={sort}><option value="catalog">Catalog order</option><option value="year">Release year</option><option value="score">Score</option><option value="title">Title</option></select></label>
        </div>
        <div className="catalog-filter-summary">
          <span>{filteredShows.length} {filteredShows.length === 1 ? "title" : "titles"}{activeFilterCount ? ` · ${activeFilterCount} active filters` : ""}</span>
          <button disabled={!activeFilterCount} onClick={clearFilters} type="button"><RotateCcw aria-hidden="true" size={14} /> Clear all</button>
        </div>
      </section>

      {filteredShows.length ? (
        <div className="catalog-grid">
          {filteredShows.map((show) => (
            <ShowCard
              key={show.id}
              onMoreInfo={(selected) => router.push(`/title/${selected.slug || selected.id}`)}
              onToggleSaved={toggleSaved}
              saved={savedIds.includes(String(show.id || show.slug))}
              show={show}
            />
          ))}
        </div>
      ) : (
        <div className="catalog-empty" role="status">
          <h2>{onlySaved ? "Your list is waiting" : "No titles match these filters"}</h2>
          <p>{onlySaved ? "Save a title from its card or details page to keep it here." : "Try a broader search or clear some filters."}</p>
          {onlySaved ? <button onClick={() => router.push("/explore")} type="button">Explore the catalog</button> : <button onClick={clearFilters} type="button">Clear filters</button>}
        </div>
      )}
    </main>
  );
}