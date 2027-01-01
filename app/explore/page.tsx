import type { Metadata } from "next";
import CatalogBrowser from "@/components/CatalogBrowser";
import SiteFrame from "@/components/SiteFrame";
import { shows } from "@/lib/catalog";
import { absoluteUrl, safeJsonLd } from "@/lib/site";

const typeNames: Record<string, string> = {
  anime: "Anime",
  kdrama: "K-Dramas",
  movie: "Movies",
  cartoon: "Cartoons",
  series: "Series",
};

interface ExplorePageProps {
  searchParams: Promise<{ type?: string; genre?: string; year?: string; language?: string; q?: string; sort?: string }>;
}

export async function generateMetadata({ searchParams }: ExplorePageProps): Promise<Metadata> {
  const filters = await searchParams;
  const type = (filters.type || "all").toLowerCase();
  const typeLabel = typeNames[type];
  const hasExtraFilters = Boolean(filters.genre || filters.year || filters.language || filters.q || filters.sort);

  if (typeLabel && !hasExtraFilters) {
    const canonical = `/explore?type=${type}`;
    return {
      title: `Explore ${typeLabel} – Browse Titles`,
      description: `Browse ${typeLabel.toLowerCase()} in The Movies Club catalog. Discover titles by release year, language, genre, and more.`,
      alternates: { canonical },
    };
  }

  return {
    title: "Explore Movies, Anime, K-Dramas & Cartoons",
    description: "Browse the Movies, Anime, K-Dramas, and Cartoons catalog on The Movies Club.",
    alternates: { canonical: "/explore" },
    ...(hasExtraFilters || (filters.type && !typeLabel)
      ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } }
      : {}),
  };
}


export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const filters = await searchParams;
  const type = (filters.type || "all").toLowerCase();
  const typeLabel = typeNames[type];
  const title = typeLabel ? `Explore ${typeLabel}` : "Explore";
  const hasExtraFilters = Boolean(filters.genre || filters.year || filters.language || filters.q || filters.sort);
  const collectionShows = typeLabel ? shows.filter((show) => show.type === type) : shows;
  const collectionUrl = typeLabel && !hasExtraFilters
    ? absoluteUrl(`/explore?type=${type}`)
    : absoluteUrl("/explore");
  const collectionData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: title,
    url: collectionUrl,
    mainEntity: {
      "@type": "ItemList",
      name: `${title} on The Movies Club`,
      numberOfItems: collectionShows.length,
      itemListElement: collectionShows.slice(0, 50).map((show, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: show.title,
        url: absoluteUrl(`/title/${encodeURIComponent(show.slug)}`),
      })),
    },
  };

  return (
    <SiteFrame>
      {!hasExtraFilters && (type === "all" || typeLabel) ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionData) }}
        />
      ) : null}
      <CatalogBrowser
        initialGenre={filters.genre}
        initialLanguage={filters.language}
        initialQuery={filters.q}
        initialSort={filters.sort}
        initialType={type}
        initialYear={filters.year}
        shows={shows}
        title={title}
      />
    </SiteFrame>
  );
}
