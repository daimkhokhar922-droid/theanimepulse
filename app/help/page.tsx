import type { Metadata } from "next";
import Link from "next/link";
import SiteFrame from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Help Center",
  description: "Help with browsing, saved titles, and playback on The Movies Club.",
  alternates: { canonical: "/help" },
};

export default function HelpPage() {
  return (
    <SiteFrame>
      <main className="info-page">
        <header className="catalog-heading"><span className="section-kicker">THE MOVIES CLUB / SUPPORT</span><h1>Help Center</h1><p>Quick answers for the features available on this site.</p></header>
        <section className="info-section"><h2>Saving a title</h2><p>Use the bookmark control on a title card, hero, or details page. Your list is stored in this browser on this device.</p><Link href="/my-list">Open My List</Link></section>
        <section className="info-section"><h2>Playback and progress</h2><p>Choose an available stream from the player. For direct video playback, progress is saved locally and can be resumed from Continue Watching.</p></section>
        <section className="info-section"><h2>Missing or unavailable video</h2><p>Some catalog entries may not have a working stream. Contact support with the title and episode so it can be reviewed.</p><a href="mailto:theanimepulse2@gmail.com">Email support</a></section>
      </main>
    </SiteFrame>
  );
}