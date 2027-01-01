import type { Metadata } from "next";
import CatalogBrowser from "@/components/CatalogBrowser";
import SiteFrame from "@/components/SiteFrame";
import { shows } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Search",
  description: "Search and filter titles in The Movies Club catalog.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
};

interface SearchPageProps {
  searchParams: Promise<{ q?: string; type?: string; genre?: string; year?: string; language?: string; sort?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const filters = await searchParams;

  return (
    <SiteFrame>
      <CatalogBrowser
        description={filters.q ? `Results for “${filters.q}” from the catalog.` : "Search and refine the complete catalog."}
        initialGenre={filters.genre}
        initialLanguage={filters.language}
        initialQuery={filters.q}
        initialSort={filters.sort}
        initialType={filters.type}
        initialYear={filters.year}
        shows={shows}
        title="Search titles"
      />
    </SiteFrame>
  );
}