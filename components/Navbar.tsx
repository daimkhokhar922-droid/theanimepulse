"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  AudioLines,
  Bookmark,
  Search,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import InstallAppButton from "@/components/InstallAppButton";
import type { Show } from "@/types/show";

const links = [
  ["Home", "#home"],
  ["Anime", "#anime"],
  ["K-Dramas", "#kdramas"],
  ["Cartoons", "#cartoons"],
  ["Movies", "#movies"],
] as const;

const MAX_DROPDOWN_ITEMS = 6;
const SCROLL_THRESHOLD = 24;

interface NavbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  results?: Show[];
  totalMatches?: number;
  onSelectShow?: (show: Show) => void;
  onViewAllResults?: () => void;
}

// Subscribe to browser scroll changes.
function subscribeToScroll(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("scroll", onStoreChange, {
    passive: true,
  });

  return () => {
    window.removeEventListener("scroll", onStoreChange);
  };
}

// Read the current scroll state.
function getScrollSnapshot(): boolean {
  return (
    typeof window !== "undefined" &&
    window.scrollY > SCROLL_THRESHOLD
  );
}

// Server snapshot prevents hydration mismatch.
function getServerScrollSnapshot(): boolean {
  return false;
}

export default function Navbar({
  search,
  onSearchChange,
  results = [],
  totalMatches = 0,
  onSelectShow,
  onViewAllResults,
}: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const trackedMissingQueries = useRef<Set<string>>(new Set());

  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrollSnapshot,
    getServerScrollSnapshot,
  );

  const trimmedQuery = search.trim();

  const normalizedQuery = trimmedQuery
    .toLowerCase()
    .replace(/\s+/g, " ");

  // Remove duplicate results before rendering the dropdown.
  const seenIds = new Set<string>();

  const dropdownItems = results
    .filter((item, index) => {
      const key = String(
        item.id ||
        item.slug ||
        item.title ||
        `result-${index}`,
      );

      if (seenIds.has(key)) {
        return false;
      }

      seenIds.add(key);
      return true;
    })
    .slice(0, MAX_DROPDOWN_ITEMS);

  // Close dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      const container = searchContainerRef.current;

      if (
        container &&
        event.target instanceof Node &&
        !container.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Track search queries that return no results.
  useEffect(() => {
    if (
      !dropdownOpen ||
      normalizedQuery.length < 2 ||
      dropdownItems.length > 0
    ) {
      return;
    }

    if (trackedMissingQueries.current.has(normalizedQuery)) {
      return;
    }

    const timer = window.setTimeout(() => {
      trackedMissingQueries.current.add(normalizedQuery);

      void fetch("/api/analytics/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: normalizedQuery,
        }),
        keepalive: true,
      }).catch(() => undefined);
    }, 700);

    return () => {
      window.clearTimeout(timer);
    };
  }, [dropdownOpen, normalizedQuery, dropdownItems.length]);

  const handleClearSearch = () => {
    onSearchChange("");
    setDropdownOpen(false);
    searchInputRef.current?.focus();
  };

  const handleSelectShow = (show: Show) => {
    onSelectShow?.(show);
    setDropdownOpen(false);
  };

  const handleViewAllResults = () => {
    setDropdownOpen(false);
    onViewAllResults?.();
  };

  return (
    <header
      className={`site-nav ${scrolled ? "site-nav--solid" : ""}`}
    >
      {/* Brand */}
      <a
        aria-label="The Movies Club home"
        className="brand"
        href="#home"
      >
        <AudioLines
          aria-hidden="true"
          className="brand-mark"
          size={27}
          strokeWidth={2.5}
        />

        <span className="brand-name">
          <b>THE</b> MOVIES <strong>CLUB</strong>
        </span>
      </a>

      {/* Main navigation */}
      <nav
        aria-label="Main navigation"
        className="main-nav"
      >
        {links.map(([label, href]) => (
          <a
            className="nav-link"
            href={href}
            key={label}
          >
            {label}
          </a>
        ))}

        <Link className="nav-link" href="/analytics">
          Analytics
        </Link>

        <Link className="my-list-link" href="/admin">
          Upload
        </Link>
      </nav>

      {/* Right-side actions */}
      <div className="nav-actions">
        {/* Search */}
        <div
          className="nav-search"
          ref={searchContainerRef}
        >
          <button
            aria-label="Focus title search"
            aria-expanded={dropdownOpen}
            className="icon-button search-toggle"
            onClick={() => {
              searchInputRef.current?.focus();

              if (trimmedQuery) {
                setDropdownOpen(true);
              }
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

              setDropdownOpen(
                nextValue.trim().length > 0,
              );
            }}
            onFocus={() => {
              if (trimmedQuery) {
                setDropdownOpen(true);
              }
            }}
            placeholder="Search titles"
            ref={searchInputRef}
            value={search}
          />

          {search && (
            <button
              aria-label="Clear search"
              className="icon-button nav-search-clear"
              onClick={handleClearSearch}
              type="button"
            >
              <X size={15} />
            </button>
          )}

          {/* Search dropdown */}
          {dropdownOpen && trimmedQuery && (
            <div
              aria-label="Matching titles"
              className="nav-search-dropdown"
              role="listbox"
            >
              {dropdownItems.length > 0 ? (
                <>
                  <div className="nav-search-dropdown-list">
                    {dropdownItems.map((item, index) => {
                      const thumb = (
                        item.posterImage ||
                        item.bannerImage ||
                        ""
                      ).trim();

                      const metaBits = [
                        item.type
                          ? String(item.type).toUpperCase()
                          : "",
                        item.year
                          ? String(item.year)
                          : "",
                        item.language
                          ? String(item.language)
                          : "",
                      ].filter(Boolean);

                      const itemKey = String(
                        item.id ||
                        item.slug ||
                        item.title ||
                        "result",
                      );

                      return (
                        <button
                          className="nav-search-dropdown-item"
                          key={`${itemKey}-${index}`}
                          onClick={() => handleSelectShow(item)}
                          type="button"
                        >
                          <div className="nav-search-dropdown-thumb">
                            {thumb ? (
                              <Image
                                alt={item.title || "Poster"}
                                src={thumb}
                                width={48}
                                height={68}
                                sizes="48px"
                                unoptimized
                              />
                            ) : (
                              <span>
                                {(item.title || "?").slice(0, 1)}
                              </span>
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
                    onClick={handleViewAllResults}
                    type="button"
                  >
                    <span>
                      View all results (
                      {totalMatches || dropdownItems.length}
                      )
                    </span>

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

        {/* My List */}
        <a
          className="my-list-link"
          href="#my-list"
        >
          <Bookmark size={18} />
          My List
        </a>

        {/* Install app */}
        <InstallAppButton />

        {/* Profile */}
        <div
          aria-label="Profile"
          className="profile-avatar"
          title="Your profile"
        >
          D
        </div>
      </div>
    </header>
  );
}