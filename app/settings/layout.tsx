import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your device display and playback preferences.",
  alternates: { canonical: "/settings" },
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
