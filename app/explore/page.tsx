import type { Metadata } from "next";
import CatalogBrowser from "@/components/CatalogBrowser";
import SiteFrame from "@/components/SiteFrame";
import { shows } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Explore the Catalog",
  description: "Browse the movies, anime, K-dramas, and cartoons in The Movies Club catalog.",
};

interface ExplorePageProps {
  searchParams: Promise<{ type?: string; genre?: string; year?: string; language?: string; q?: string; sort?: string }>;
}

const typeNames: Record<string, string> = {
  anime: "Anime",
  kdrama: "K-Dramas",
  movie: "Movies",
  cartoon: "Cartoons",
  series: "Series",
};

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const filters = await searchParams;
  const type = filters.type || "all";
  const title = typeNames[type] ? `Explore ${typeNames[type]}` : "Explore";

  return (
    <SiteFrame>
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