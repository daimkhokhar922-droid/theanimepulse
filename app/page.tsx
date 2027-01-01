import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import { getHeroBackdrops, shows } from "@/lib/catalog";
import { absoluteUrl, safeJsonLd, siteName, siteUrl } from "@/lib/site";
import type { HomeCatalog } from "@/types/show";

const pageTitle = "Movies, Anime, K-Dramas & Cartoons";
const pageDescription =
  "Explore movies, anime, K-dramas, and cartoons on The Movies Club. Discover trending titles, Hindi-dubbed collections, genres, and new releases.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName,
    title: `${pageTitle} | The Movies Club`,
    description: pageDescription,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "The Movies Club" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | ${siteName}`,
    description: pageDescription,
    images: ["/opengraph-image"],
  },
};

function getLocalCatalog(): HomeCatalog {
  return {
    trending: [...shows],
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
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: siteName,
        url: siteUrl,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        description: pageDescription,
        publisher: { "@id": `${siteUrl}/#organization` },
        inLanguage: "en",
      },
      {
        "@type": "ItemList",
        "@id": `${siteUrl}/#catalog`,
        name: "Featured Titles on The Movies Club",
        numberOfItems: Math.min(shows.length, 20),
        itemListElement: shows.slice(0, 20).map((show, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: show.title,
          url: absoluteUrl(`/title/${encodeURIComponent(show.slug)}`),
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <HomePage catalog={catalog} backdrops={heroBackdrops} />
    </>
  );
}