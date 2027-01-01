import type { Metadata } from "next";
import CatalogBrowser from "@/components/CatalogBrowser";
import SiteFrame from "@/components/SiteFrame";
import { shows } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Trending",
  description: "Browse titles in the catalog's current ordering.",
  alternates: { canonical: "/trending" },
};

export default function TrendingPage() {
  return (
    <SiteFrame>
      <CatalogBrowser
        description="Titles in catalog order. No unverified view or popularity counts are shown."
        shows={shows}
        title="Trending now"
      />
    </SiteFrame>
  );
}