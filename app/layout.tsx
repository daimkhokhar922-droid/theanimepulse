import type { Metadata } from "next";
import PwaServiceWorker from "@/components/PwaServiceWorker";
import "./globals.css";
import "./hero-responsive.css";

const siteUrl = "https://theanimepulse.vercel.app";
const siteName = "The Anime Pulse";
const defaultTitle = "The Anime Pulse | Anime, K-Dramas, Cartoons & Movies";
const defaultDescription =
  "Watch anime, K-dramas, cartoons, and movies online on The Anime Pulse. Discover trending series, Hindi Dubbed releases, and unforgettable stories.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s | ${siteName}`,
  },
  description: defaultDescription,
  applicationName: siteName,
  keywords: [
    "The Anime Pulse",
    "watch anime online",
    "anime Hindi Dubbed",
    "K-dramas online",
    "cartoons online",
    "movies streaming",
    "streaming website",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName,
    title: defaultTitle,
    description: defaultDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  appleWebApp: {
    capable: true,
    title: "Anime Pulse",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <PwaServiceWorker />
        {children}
      </body>
    </html>
  );
}