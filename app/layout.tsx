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
          id="adsterra-popunder-script"
          src="https://aarems.org/1/d03d521e1ac522488007815c857b73a7"
          data-cfasync="false"
          strategy="afterInteractive"
        />
        <Script
          id="adsterra-socialbar-script"
          src="https://bancadeltempoidea.org/14/bd0c55fc2b8a283379a5728ed5dca168"
          data-cfasync="false"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
