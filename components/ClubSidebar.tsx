"use client";

import {
  AudioLines,
  BarChart3,
  Bookmark,
  Compass,
  Film,
  Home,
  Tv,
  Upload,
} from "lucide-react";

const primaryLinks = [
  { label: "Home", href: "#home", icon: Home },
  { label: "Explore", href: "#trending", icon: Compass },
  { label: "Anime", href: "#anime", icon: Tv },
  { label: "Movies", href: "#movies", icon: Film },
  { label: "My List", href: "#my-list", icon: Bookmark },
];

export default function ClubSidebar() {
  return (
    <aside aria-label="The Movies Club quick navigation" className="club-sidebar">
      <a aria-label="The Movies Club home" className="club-sidebar-mark" href="#home">
        <AudioLines aria-hidden="true" size={25} strokeWidth={2.2} />
      </a>

      <nav aria-label="Quick navigation" className="club-sidebar-links">
        {primaryLinks.map(({ label, href, icon: Icon }, index) => (
          <a
            aria-label={label}
            className={`club-sidebar-link ${index === 0 ? "is-current" : ""}`}
            href={href}
            key={label}
            title={label}
          >
            <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
            <span>{label}</span>
          </a>
        ))}
      </nav>

      <div className="club-sidebar-bottom">
        <a aria-label="Analytics" className="club-sidebar-link" href="/analytics" title="Analytics">
          <BarChart3 aria-hidden="true" size={19} strokeWidth={1.9} />
          <span>Analytics</span>
        </a>
        <a aria-label="Content upload" className="club-sidebar-link" href="/admin" title="Content upload">
          <Upload aria-hidden="true" size={19} strokeWidth={1.9} />
          <span>Upload</span>
        </a>
      </div>
    </aside>
  );
}
