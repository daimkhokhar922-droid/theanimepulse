import type { MetadataRoute } from "next";
import { getAllWatchRoutes, shows } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

/** Escape text values because Next.js writes sitemap metadata values as supplied. */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function addEntry(
  entries: Map<string, MetadataRoute.Sitemap[number]>,
  path: string,
  options: Omit<MetadataRoute.Sitemap[number], "url"> = {},
) {
  const canonicalUrl = absoluteUrl(path);
  if (entries.has(canonicalUrl)) return;

  // Sitemap URLs may contain query parameters such as season=1&episode=2.
  // XML requires ampersands and other reserved characters to be entity-escaped.
  const safeOptions = {
    ...options,
    ...(options.images ? { images: options.images.map(escapeXml) } : {}),
  };
  entries.set(canonicalUrl, { url: escapeXml(canonicalUrl), ...safeOptions });
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  // Public landing pages that provide useful catalog navigation.
  addEntry(entries, "/", { changeFrequency: "weekly", priority: 1 });
  addEntry(entries, "/explore", { changeFrequency: "weekly", priority: 0.9 });
  addEntry(entries, "/trending", { changeFrequency: "daily", priority: 0.8 });
  if (shows.some((show) => show.status === "Upcoming")) {
    addEntry(entries, "/calendar", { changeFrequency: "weekly", priority: 0.6 });
  }
  addEntry(entries, "/help", { changeFrequency: "monthly", priority: 0.4 });
  addEntry(entries, "/privacy", { changeFrequency: "yearly", priority: 0.2 });
  addEntry(entries, "/terms", { changeFrequency: "yearly", priority: 0.2 });

  // Stable category landing URLs are indexable and have matching canonical metadata.
  for (const type of ["anime", "kdrama", "movie", "cartoon", "series"]) {
    if (!shows.some((show) => show.type === type)) continue;
    addEntry(entries, `/explore?type=${type}`, { changeFrequency: "weekly", priority: 0.7 });
  }

  // Every title detail page is a unique, useful catalog landing page.
  for (const show of shows) {
    const imageUrls = Array.from(new Set([show.posterImage, show.bannerImage].filter(
      (value): value is string => typeof value === "string" && /^https?:\/\//i.test(value),
    )));
    addEntry(entries, `/title/${encodeURIComponent(show.slug)}`, {
      changeFrequency: "monthly",
      priority: 0.8,
      ...(imageUrls.length ? { images: imageUrls } : {}),
    });
  }

  // Include playable watch pages. Episode query parameters are intentional canonical URLs.
  // The watch route marks pages without a playable stream as noindex.
  for (const route of getAllWatchRoutes(true)) {
    addEntry(entries, route.path, {
      changeFrequency: "monthly",
      priority: route.type === "movie" ? 0.75 : 0.65,
    });
  }

  return Array.from(entries.values());
}
