import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Movies Club",
    short_name: "Movies Club",
    description: "Your next anime, K-drama, or movie obsession starts here.",
    start_url: "/?source=installed-app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#08090b",
    theme_color: "#08090b",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}