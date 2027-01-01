import type { Metadata } from "next";
import SiteFrame from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read how The Movies Club handles browser-stored preferences, playback progress, analytics, and reviews.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <SiteFrame>
      <main className="info-page"><header className="catalog-heading"><span className="section-kicker">THE MOVIES CLUB / LEGAL</span><h1>Privacy Policy</h1><p>Last updated January 1, 2027</p></header>
        <section className="info-section"><h2>Data stored on your device</h2><p>Your saved titles, playback progress, and playback preferences are stored in your browser's local storage. Clearing browser data removes these preferences.</p></section>
        <section className="info-section"><h2>Site analytics and reviews</h2><p>When enabled, the site records title views, search requests, and optional community reviews through its existing API routes. Do not include personal or sensitive information in a review.</p></section>
        <section className="info-section"><h2>Contact</h2><p>Questions about this notice can be sent to <a href="mailto:theanimepulse2@gmail.com">theanimepulse2@gmail.com</a>.</p></section>
      </main>
    </SiteFrame>
  );
}