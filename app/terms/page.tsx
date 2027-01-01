import type { Metadata } from "next";
import SiteFrame from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Review the terms for browsing The Movies Club catalog and using its available playback features.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <SiteFrame>
      <main className="info-page"><header className="catalog-heading"><span className="section-kicker">THE MOVIES CLUB / LEGAL</span><h1>Terms of Service</h1><p>Last updated January 1, 2027</p></header>
        <section className="info-section"><h2>Using the site</h2><p>The Movies Club provides catalog browsing and playback interfaces. Availability and playback quality depend on the configured source for each title.</p></section>
        <section className="info-section"><h2>Availability</h2><p>Catalog information and stream links may change or become unavailable. The site does not guarantee uninterrupted access to any title.</p></section>
        <section className="info-section"><h2>Contact</h2><p>For questions, contact <a href="mailto:theanimepulse2@gmail.com">theanimepulse2@gmail.com</a>.</p></section>
      </main>
    </SiteFrame>
  );
}