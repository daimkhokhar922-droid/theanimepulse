"use client";

import {
  BarChart3,
  Bookmark,
  CalendarDays,
  Compass,
  Home,
  Moon,
  Settings,
  Sun,
  TrendingUp,
  CircleHelp,
  MoreHorizontal,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const primaryLinks = [
  { label: "Home", href: "/", icon: Home },
  { label: "Explore", href: "/explore", icon: Compass },
  { label: "My List", href: "/my-list", icon: Bookmark },
  { label: "Trending", href: "/trending", icon: TrendingUp },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
];

export default function ClubSidebar() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    try {
      const root = document.documentElement;
      root.setAttribute("data-low-light", String(localStorage.getItem("tap:data-low-light") === "true"));
      root.setAttribute("data-high-contrast", String(localStorage.getItem("tap:data-high-contrast") === "true"));
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [moreOpen]);

  const setDisplayMode = (key: "data-low-light" | "data-high-contrast") => {
    const root = document.documentElement;
    const enabled = root.getAttribute(key) !== "true";
    root.setAttribute(key, String(enabled));
    try {
      localStorage.setItem(`tap:${key}`, String(enabled));
    } catch {
      return;
    }
  };

  return (
    <aside aria-label="The Movies Club quick navigation" className="club-sidebar">
      <nav aria-label="Quick navigation" className="club-sidebar-links">
        {primaryLinks.map(({ label, href, icon: Icon }) => (
          <Link
            aria-label={label}
            aria-current={pathname === href ? "page" : undefined}
            className={`club-sidebar-link ${pathname === href ? "is-current" : ""} ${["Calendar", "Analytics", "Settings"].includes(label) ? "club-sidebar-more-item" : ""}`}
            href={href}
            key={label}
            title={label}
          >
            <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        ))}
        <button
          aria-expanded={moreOpen}
          aria-haspopup="menu"
          aria-label="More navigation options"
          className={`club-sidebar-link club-sidebar-more-trigger ${moreOpen || ["/calendar", "/analytics", "/settings", "/help"].includes(pathname) ? "is-current" : ""}`}
          onClick={() => setMoreOpen((open) => !open)}
          type="button"
        >
          <MoreHorizontal aria-hidden="true" size={18} strokeWidth={1.9} />
          <span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div aria-label="More navigation" className="club-sidebar-more-menu" role="menu">
          <Link href="/calendar" onClick={() => setMoreOpen(false)} role="menuitem">Calendar</Link>
          <Link href="/analytics" onClick={() => setMoreOpen(false)} role="menuitem">Analytics</Link>
          <Link href="/settings" onClick={() => setMoreOpen(false)} role="menuitem">Settings</Link>
          <Link href="/help" onClick={() => setMoreOpen(false)} role="menuitem">Help center</Link>
          <button onClick={() => { setDisplayMode("data-low-light"); setMoreOpen(false); }} role="menuitem" type="button">Toggle brightness</button>
          <button onClick={() => { setDisplayMode("data-high-contrast"); setMoreOpen(false); }} role="menuitem" type="button">Toggle contrast</button>
        </div>
      )}

      <div className="club-sidebar-bottom">
        <button aria-label="Toggle reduced brightness" className="club-sidebar-link" onClick={() => setDisplayMode("data-low-light")} title="Toggle reduced brightness" type="button">
          <Sun aria-hidden="true" size={18} strokeWidth={1.9} />
          <span>Brightness</span>
        </button>
        <button aria-label="Toggle high contrast" className="club-sidebar-link" onClick={() => setDisplayMode("data-high-contrast")} title="Toggle high contrast">
          <Moon aria-hidden="true" size={18} strokeWidth={1.9} />
          <span>Contrast</span>
        </button>
        <Link aria-label="Help center" className="club-sidebar-link" href="/help" title="Help center">
          <CircleHelp aria-hidden="true" size={18} strokeWidth={1.9} />
          <span>Help</span>
        </Link>
      </div>
    </aside>
  );
}
