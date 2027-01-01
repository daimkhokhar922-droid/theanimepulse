// app/layout.tsx
import type { Metadata, Viewport } from "next";
import PwaServiceWorker from "@/components/PwaServiceWorker";
import { siteName, siteUrl } from "@/lib/site";
import "./globals.css";
import "./hero-responsive.css";
import "./cinematic-theme.css";

const defaultTitle = "The Movies Club | Movies, Anime, K-Dramas & Cartoons";
const defaultDescription =
  "Explore movies, anime, K-dramas, and cartoons on The Movies Club. Discover titles by genre, language, release year, and more.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  creator: siteName,
  publisher: siteName,
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  title: {
    default: defaultTitle,
    template: `%s | ${siteName}`,
  },
  description: defaultDescription,
  applicationName: siteName,
  icons: {
    icon: [
      { url: "/icon/192", type: "image/png", sizes: "192x192" },
      { url: "/icon/512", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon", type: "image/png", sizes: "180x180" }],
  },
  keywords: [
    "The Movies Club",
    "watch movies online",
    "movies Hindi Dubbed",
    "anime online",
    "K-dramas online",
    "cartoons online",
    "streaming website",
  ],
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName,
    title: defaultTitle,
    description: defaultDescription,
    locale: "en_US",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "The Movies Club" }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "The Movies Club" }],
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
    title: "The Movies Club",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#08090b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body>
        <PwaServiceWorker />
        {children}
      </body>
    </html>
  );
}