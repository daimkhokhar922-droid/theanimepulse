import type { Metadata } from "next";
import AdsterraNativeBanner from "@/components/AdsterraNativeBanner";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://theanimepulse.org"),
  title: "The Anime Pulse | Stories with a pulse",
  description: "Your next anime, K-drama, or movie obsession starts here.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        {children}
        <AdsterraNativeBanner className="site-native-ad" />
      </body>
    </html>
  );
}
