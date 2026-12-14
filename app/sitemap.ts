import type { MetadataRoute } from "next";
import { getAllWatchRoutes } from "@/lib/catalog";

const siteUrl = "https://theanimepulse.vercel.app";

function buildSafeUrl(rawPath: string): string | null {
  const trimmed = String(rawPath || "").trim();
  if (!trimmed) return null;

  // Agar path mein '&', query string ya space hai to XML break kar sakta hai
  if (trimmed.includes("&") || trimmed.includes("?") || trimmed.includes("#")) {
    return null;
  }

  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;

  try {
    const encoded = encodeURI(normalizedPath);
    const parsed = new URL(encoded, siteUrl);
    const finalUrl = parsed.toString();

    // Final safety check: '&' kisi bhi surat mein na ho
    if (finalUrl.includes("&")) return null;
    return finalUrl;
  } catch {
    return null;
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const watchRoutes = getAllWatchRoutes(true);

  const entriesByUrl = new Map<string, MetadataRoute.Sitemap[number]>();

  entriesByUrl.set(siteUrl, {
    url: siteUrl,
    lastModified: now,
    changeFrequency: "daily",
    priority: 1,
  });

  for (const route of watchRoutes) {
    const safeUrl = buildSafeUrl(route.path);
    if (!safeUrl || entriesByUrl.has(safeUrl)) continue;

    entriesByUrl.set(safeUrl, {
      url: safeUrl,
      lastModified: now,
      changeFrequency: route.type === "movie" ? "monthly" : "weekly",
      priority: route.type === "movie" ? 0.8 : 0.7,
    });
  }

  return Array.from(entriesByUrl.values());
}