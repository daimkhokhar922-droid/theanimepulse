import type { Metadata } from "next";
import LiveAnalyticsDashboard from "@/components/LiveAnalyticsDashboard";

export const metadata: Metadata = {
  title: "Live Analytics",
  description: "See what is playing right now, top watched content, reach, and requested titles.",
};

export default function AnalyticsPage() {
  return <LiveAnalyticsDashboard />;
}