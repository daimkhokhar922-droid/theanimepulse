"use client";

import { AudioLines, Bookmark, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import InstallAppButton from "@/components/InstallAppButton";

const links = [
  ["Home", "#home"],
  ["Anime", "#anime"],
  ["K-Dramas", "#kdramas"],
  ["Cartoons", "#cartoons"],
  ["Movies", "#movies"],
  ["Series", "#series"],
];

interface NavbarProps {
  search: string;
  onSearchChange: (value: string) => void;
}

export default function Navbar({ search, onSearchChange }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 24);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  return (
    <header className={`site-nav ${scrolled ? "site-nav--solid" : ""}`}>
      <a aria-label="The Anime Pulse home" className="brand" href="#home">
        <AudioLines aria-hidden="true" className="brand-mark" size={27} strokeWidth={2.5} />
        <span className="brand-name"><b>THE</b> ANIME <strong>PULSE</strong></span>
      </a>
      <nav aria-label="Main navigation" className="main-nav">
        {links.map(([label, href]) => (
          <a className="nav-link" href={href} key={label}>{label}</a>
        ))}
        <a className="my-list-link" href="/admin">
          Upload
        </a>
      </nav>
      <div className="nav-actions">
        <div className="nav-search">
          <button
            aria-label="Focus title search"
            className="icon-button search-toggle"
            onClick={() => searchInputRef.current?.focus()}
            type="button"
          >
            <Search size={17} />
          </button>
          <input
            aria-label="Search titles"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search titles"
            ref={searchInputRef}
            value={search}
          />
        </div>
        <a className="my-list-link" href="#my-list">
          <Bookmark size={18} />
          My List
        </a>
        <InstallAppButton />
        <div aria-label="Profile" className="profile-avatar" title="Your profile">D</div>
      </div>
    </header>
  );
}