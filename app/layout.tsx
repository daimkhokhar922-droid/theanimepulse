import type { Metadata } from "next";
import Script from "next/script";
import AdsterraNativeBanner from "@/components/AdsterraNativeBanner";
import PwaServiceWorker from "@/components/PwaServiceWorker";
import "./globals.css";
import "./hero-responsive.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://theanimepulse.org"),
  title: "The Anime Pulse | Stories with a pulse",
  description: "Your next anime, K-drama, or movie obsession starts here.",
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
        <AdsterraNativeBanner className="site-native-ad" />
        <Script
          id="adsterra-primary-script"
          src="https://abscloud.org/1/3d5a1771aa721a658312335bc8610059"
          data-cfasync="false"
          strategy="afterInteractive"
        />
        <Script
          id="adsterra-secondary-script"
          src="https://bauval.org/14/07f094447dafeb24f1d0588b826461f3"
          data-cfasync="false"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
