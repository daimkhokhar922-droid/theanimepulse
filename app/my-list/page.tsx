import type { Metadata } from "next";
import CatalogBrowser from "@/components/CatalogBrowser";
import SiteFrame from "@/components/SiteFrame";
import { shows } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "My List",
  description: "Your saved titles on The Movies Club.",
};

export default function MyListPage() {
  return (
    <SiteFrame>
      <CatalogBrowser
        description="Your saved titles, stored on this device."
        onlySaved
        shows={shows}
        title="My List"
      />
    </SiteFrame>
  );
}