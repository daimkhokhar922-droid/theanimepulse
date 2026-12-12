import type { Metadata } from "next";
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
      </body>
    </html>
  );
}