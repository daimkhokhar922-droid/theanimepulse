import type { Metadata } from "next";
import LiveAnalyticsDashboard from "@/components/LiveAnalyticsDashboard";
import SiteFrame from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Live Analytics",
  description: "See what is playing right now, top watched content, reach, and requested titles.",
  alternates: { canonical: "/analytics" },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AnalyticsPage() {
  return <SiteFrame className="utility-shell"><main><LiveAnalyticsDashboard /></main></SiteFrame>;
}