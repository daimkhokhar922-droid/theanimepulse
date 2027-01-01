"use client";

import { ArrowUpRight, AudioLines, Bookmark, ChevronDown, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import InstallAppButton from "@/components/InstallAppButton";
import type { Show } from "@/types/show";

const links = [
  ["Home", "/"],
  ["Anime", "/explore?type=anime"],
  ["K-Dramas", "/explore?type=kdrama"],
  ["Movies", "/explore?type=movie"],
  ["Cartoons", "/explore?type=cartoon"],
];

const MAX_DROPDOWN_ITEMS = 6;

export interface NavbarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  results?: Show[];
  totalMatches?: number;
  onSelectShow?: (show: Show) => void;
  onViewAllResults?: () => void;
}

interface SearchSuggestion {
  id: string;
  slug: string;
  title: string;
  type: string;
  year: number;
  language: string;
  posterImage: string;
  bannerImage: string;
}

interface SearchResponse {
  items: SearchSuggestion[];
  total: number;
}

interface AccountSession {
  configured: boolean;
  user: { id: string; email: string | null } | null;
}

export default function Navbar({
  search,
  onSearchChange,
  results,
  totalMatches,
  onSelectShow,
  onViewAllResults,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [accountSession, setAccountSession] = useState<AccountSession | null>(null);
  const [localSearch, setLocalSearch] = useState("");
  const [remoteResults, setRemoteResults] = useState<SearchSuggestion[]>([]);
  const [remoteTotal, setRemoteTotal] = useState(0);
  const query = search ?? localSearch;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLFormElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const trackedMissingQueries = useRef<Set<string>>(new Set());

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const loadAccountSession = () => {
      void fetch("/api/auth/session", { cache: "no-store" })
        .then(async (response) => response.ok ? response.json() as Promise<AccountSession> : null)
        .then((session) => {
          if (active && session) setAccountSession(session);
        })
        .catch(() => undefined);
    };

    loadAccountSession();
    window.addEventListener("tap-auth-change", loadAccountSession);
    return () => {
      active = false;
      window.removeEventListener("tap-auth-change", loadAccountSession);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (!headerRef.current?.contains(event.target as Node)) {
        setCategoryOpen(false);
        setProfileOpen(false);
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

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase().replace(/\s+/g, " ");
  const availableResults: SearchSuggestion[] = results ?? remoteResults;
  const dropdownItems = availableResults.slice(0, MAX_DROPDOWN_ITEMS);

  useEffect(() => {
    if (results !== undefined) return;
    if (normalizedQuery.length < 2) {
      setRemoteResults([]);
      setRemoteTotal(0);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      void fetch(`/api/search?q=${encodeURIComponent(normalizedQuery)}`, { cache: "no-store" })
        .then(async (response) => response.ok ? response.json() as Promise<SearchResponse> : null)
        .then((response) => {
          if (!active || !response) return;
          setRemoteResults(response.items);
          setRemoteTotal(response.total);
        })
        .catch(() => {
          if (active) {
            setRemoteResults([]);
            setRemoteTotal(0);
          }
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [normalizedQuery, results]);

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
    <header className={`site-nav ${scrolled ? "site-nav--solid" : ""}`} ref={headerRef}>
      <Link aria-label="The Movies Club home" className="brand" href="/">
        <AudioLines aria-hidden="true" className="brand-mark" size={27} strokeWidth={2.5} />
        <span className="brand-name">
          <b>THE</b> MOVIES <strong>CLUB</strong>
        </span>
      </Link>
      <nav aria-label="Main navigation" className="main-nav">
        {links.map(([label, href]) => (
          <Link aria-current={pathname === href.split("?")[0] ? "page" : undefined} className={`nav-link ${pathname === href.split("?")[0] ? "is-current" : ""}`} href={href} key={label}>
            {label}
          </Link>
        ))}
        <div className="nav-menu-wrap">
          <button aria-expanded={categoryOpen} className="nav-link nav-menu-trigger" onClick={() => setCategoryOpen((open) => !open)} type="button">
            Categories <ChevronDown aria-hidden="true" size={13} />
          </button>
          {categoryOpen && (
            <div className="nav-menu-dropdown">
              {[["All titles", "/explore"], ["Anime", "/explore?type=anime"], ["K-Dramas", "/explore?type=kdrama"], ["Movies", "/explore?type=movie"], ["Cartoons", "/explore?type=cartoon"], ["Browse by genre", "/#genres"]].map(([label, href]) => (
                <Link href={href} key={href} onClick={() => setCategoryOpen(false)}>{label}</Link>
              ))}
            </div>
          )}
        </div>
      </nav>
      <div className="nav-actions">
        <form className="nav-search" onSubmit={(event) => {
          event.preventDefault();
          if (!trimmedQuery) return;
          if (onViewAllResults) onViewAllResults();
          else router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`);
          setDropdownOpen(false);
        }} ref={searchContainerRef}>
          <input
            aria-label="Search titles"
            onChange={(event) => {
              const nextValue = event.target.value;
              if (onSearchChange) onSearchChange(nextValue);
              else setLocalSearch(nextValue);
              setDropdownOpen(nextValue.trim().length > 0);
            }}
            onFocus={() => {
              if (trimmedQuery) setDropdownOpen(true);
            }}
            placeholder="Search titles"
            ref={searchInputRef}
            value={query}
          />
          {query ? (
            <button
              aria-label="Clear search"
              className="icon-button nav-search-clear"
              onClick={() => {
                if (onSearchChange) onSearchChange("");
                else setLocalSearch("");
                setDropdownOpen(false);
                searchInputRef.current?.focus();
              }}
              type="button"
            >
              <X size={15} />
            </button>
          ) : null}
          <button aria-label="Search" className="icon-button search-toggle" type="submit"><Search size={17} /></button>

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
                            const fullShow = results?.find((show) => show.slug === item.slug);
                            if (onSelectShow && fullShow) onSelectShow(fullShow);
                            else router.push(`/title/${item.slug || item.id}`);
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
                      if (onViewAllResults) onViewAllResults();
                      else router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`);
                    }}
                    type="button"
                  >
                    <span>View all results ({totalMatches ?? remoteTotal ?? dropdownItems.length})</span>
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
        </form>
        <Link className="my-list-link" href="/my-list">
          <Bookmark size={18} />
          My List
        </Link>
        <div className="profile-menu-wrap">
          <button aria-label="Open profile menu" aria-expanded={profileOpen} className="profile-avatar" onClick={() => setProfileOpen((open) => !open)} type="button">{accountSession?.user?.email?.slice(0, 1).toUpperCase() || "D"}</button>
          {profileOpen && <div className="profile-menu-dropdown">
            <strong className="profile-menu-email">{accountSession?.user?.email || "Guest profile"}</strong>
            <Link href="/account" onClick={() => setProfileOpen(false)}>{accountSession?.user ? "Manage account" : "Create account / Sign in"}</Link>
            <Link href="/my-list" onClick={() => setProfileOpen(false)}>My List</Link>
            <Link href="/settings" onClick={() => setProfileOpen(false)}>Settings</Link>
            <Link href="/analytics" onClick={() => setProfileOpen(false)}>Analytics</Link>
            <Link href="/admin" onClick={() => setProfileOpen(false)}>Content upload</Link>
            {accountSession?.user && <button className="profile-menu-signout" onClick={async () => {
              const response = await fetch("/api/auth/logout", { method: "POST" });
              if (response.ok) {
                setAccountSession((current) => current ? { ...current, user: null } : current);
                window.dispatchEvent(new Event("tap-auth-change"));
              }
              setProfileOpen(false);
            }} type="button">Sign out</button>}
            <InstallAppButton />
          </div>}
        </div>
      </div>
    </header>
  );
}
