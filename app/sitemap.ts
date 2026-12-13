import type { MetadataRoute } from "next";
import { getAllWatchRoutes } from "@/lib/catalog";

const siteUrl = "https://theanimepulse.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const watchRoutes = getAllWatchRoutes(true);

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  const dynamicEntries: MetadataRoute.Sitemap = watchRoutes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.type === "movie" ? "monthly" : "weekly",
    priority: route.type === "movie" ? 0.8 : 0.7,
  }));

  return [...staticEntries, ...dynamicEntries];
}