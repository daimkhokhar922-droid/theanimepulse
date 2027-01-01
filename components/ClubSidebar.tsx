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
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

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

  useEffect(() => {
    try {
      const root = document.documentElement;
      root.setAttribute("data-low-light", String(localStorage.getItem("tap:data-low-light") === "true"));
      root.setAttribute("data-high-contrast", String(localStorage.getItem("tap:data-high-contrast") === "true"));
    } catch {
      return;
    }
  }, []);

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
            className={`club-sidebar-link ${pathname === href ? "is-current" : ""}`}
            href={href}
            key={label}
            title={label}
          >
            <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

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
