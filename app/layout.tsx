import type { Metadata } from "next";
import Script from "next/script";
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
        <Script
          data-cfasync="false"
          id="abscloud-ads"
          src="https://abscloud.org/1/3d5a1771aa721a658312335bc8610059"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
