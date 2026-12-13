import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import { getHeroBackdrops, getWatchUrl, shows } from "@/lib/catalog";
import type { HomeCatalog } from "@/types/show";

const siteUrl = "https://theanimepulse.vercel.app";
const pageTitle = "Watch Anime, K-Dramas, Cartoons & Movies Online For Free";
const pageDescription =
  "Stream anime, K-dramas, cartoons, and movies on The Anime Pulse. Browse trending titles, Hindi Dubbed releases, and series episodes in one place.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "The Anime Pulse",
    title: `${pageTitle} | The Anime Pulse`,
    description: pageDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | The Anime Pulse`,
    description: pageDescription,
  },
};

function getLocalCatalog(): HomeCatalog {
  return {
    trending: [...shows].sort((a, b) => b.year - a.year || a.id.localeCompare(b.id)),
    anime: shows.filter((show) => show.type === "anime"),
    kdramas: shows.filter((show) => show.type === "kdrama"),
    cartoons: shows.filter((show) => show.type === "cartoon"),
    movies: shows.filter((show) => show.type === "movie"),
  };
}

export default async function Home() {
  const catalog = getLocalCatalog();
  const heroBackdrops = getHeroBackdrops(10);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "The Anime Pulse",
        description: pageDescription,
        inLanguage: "en",
      },
      {
        "@type": "ItemList",
        "@id": `${siteUrl}/#catalog`,
        name: "Featured Titles on The Anime Pulse",
        numberOfItems: shows.length,
        itemListElement: shows.slice(0, 20).map((show, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: show.title,
          url: `${siteUrl}${getWatchUrl(show)}`,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <HomePage catalog={catalog} backdrops={heroBackdrops} />
    </>
  );
}