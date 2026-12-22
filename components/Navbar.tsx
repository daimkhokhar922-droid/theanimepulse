"use client";

import { ArrowUpRight, AudioLines, Bookmark, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import InstallAppButton from "@/components/InstallAppButton";
import type { Show } from "@/types/show";

const links = [
  ["Home", "#home"],
  ["Anime", "#anime"],
  ["K-Dramas", "#kdramas"],
  ["Cartoons", "#cartoons"],
  ["Movies", "#movies"],
];

const MAX_DROPDOWN_ITEMS = 6;

interface NavbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  results?: Show[];
  totalMatches?: number;
  onSelectShow?: (show: Show) => void;
  onViewAllResults?: () => void;
}

export default function Navbar({
  search,
  onSearchChange,
  results = [],
  totalMatches = 0,
  onSelectShow,
  onViewAllResults,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const trackedMissingQueries = useRef<Set<string>>(new Set());

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const trimmedQuery = search.trim();
  const normalizedQuery = trimmedQuery.toLowerCase().replace(/\s+/g, " ");
  const dropdownItems = results.slice(0, MAX_DROPDOWN_ITEMS);

  useEffect(() => {
    if (!dropdownOpen || normalizedQuery.length < 2 || dropdownItems.length > 0) {
      return;
    }
    if (trackedMissingQueries.current.has(normalizedQuery)) {
      return;
    }

    const timer = window.setTimeout(() => {
      trackedMissingQueries.current.add(normalizedQuery);
      void fetch("/api/analytics/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: normalizedQuery }),
        keepalive: true,
      }).catch(() => undefined);
    }, 700);

    return () => window.clearTimeout(timer);
  }, [dropdownOpen, normalizedQuery, dropdownItems.length]);

  return (
    <header className={`site-nav ${scrolled ? "site-nav--solid" : ""}`}>
      <a aria-label="The Anime Pulse home" className="brand" href="#home">
        <AudioLines aria-hidden="true" className="brand-mark" size={27} strokeWidth={2.5} />
        <span className="brand-name">
          <b>THE</b> ANIME <strong>PULSE</strong>
        </span>
      </a>
      <nav aria-label="Main navigation" className="main-nav">
        {links.map(([label, href]) => (
          <a className="nav-link" href={href} key={label}>
            {label}
          </a>
        ))}
        <a className="nav-link" href="/analytics">
          Analytics
        </a>
        <a className="my-list-link" href="/admin">
          Upload
        </a>
      </nav>
      <div className="nav-actions">
        <div className="nav-search" ref={searchContainerRef}>
          <button
            aria-label="Focus title search"
            className="icon-button search-toggle"
            onClick={() => {
              searchInputRef.current?.focus();
              if (trimmedQuery) setDropdownOpen(true);
            }}
            type="button"
          >
            <Search size={17} />
          </button>
          <input
            aria-label="Search titles"
            onChange={(event) => {
              const nextValue = event.target.value;
              onSearchChange(nextValue);
              setDropdownOpen(nextValue.trim().length > 0);
            }}
            onFocus={() => {
              if (trimmedQuery) setDropdownOpen(true);
            }}
            placeholder="Search titles"
            ref={searchInputRef}
            value={search}
          />
          {search ? (
            <button
              aria-label="Clear search"
              className="icon-button nav-search-clear"
              onClick={() => {
                onSearchChange("");
                setDropdownOpen(false);
                searchInputRef.current?.focus();
              }}
              type="button"
            >
              <X size={15} />
            </button>
          ) : null}

          {dropdownOpen && trimmedQuery && (
            <div aria-label="Matching titles" className="nav-search-dropdown" role="listbox">
              {dropdownItems.length > 0 ? (
                <>
                  <div className="nav-search-dropdown-list">
                    {dropdownItems.map((item, idx) => {
                      const thumb = (item.posterImage || item.bannerImage || "").trim();
                      const metaBits = [
                        item.type ? String(item.type).toUpperCase() : "",
                        item.year ? String(item.year) : "",
                        item.language ? String(item.language) : "",
                      ].filter(Boolean);

                      return (
                        <button
                          className="nav-search-dropdown-item"
                          key={String(item.id || item.slug || item.title || idx)}
                          onClick={() => {
                            onSelectShow?.(item);
                            setDropdownOpen(false);
                          }}
                          type="button"
                        >
                          <div className="nav-search-dropdown-thumb">
                            {thumb ? (
                              <img alt={item.title || "Poster"} src={thumb} />
                            ) : (
                              <span>{(item.title || "?").slice(0, 1)}</span>
                            )}
                          </div>
                          <div className="nav-search-dropdown-info">
                            <span className="nav-search-dropdown-title">
                              {item.title || "Untitled"}
                            </span>
                            {metaBits.length > 0 && (
                              <span className="nav-search-dropdown-meta">
                                {metaBits.join(" · ")}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    className="nav-search-dropdown-footer"
                    onClick={() => {
                      setDropdownOpen(false);
                      onViewAllResults?.();
                    }}
                    type="button"
                  >
                    <span>View all results ({totalMatches || dropdownItems.length})</span>
                    <ArrowUpRight size={16} />
                  </button>
                </>
              ) : (
                <div className="nav-search-dropdown-empty">
                  No matches found for “{trimmedQuery}”.
                </div>
              )}
            </div>
          )}
        </div>
        <a className="my-list-link" href="#my-list">
          <Bookmark size={18} />
          My List
        </a>
        <InstallAppButton />
        <div aria-label="Profile" className="profile-avatar" title="Your profile">
          D
        </div>
      </div>
    </header>
  );
}
