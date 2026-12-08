import HomePage from "@/components/HomePage";
import { shows } from "@/lib/catalog";
import type { HomeCatalog } from "@/types/show";

function getLocalCatalog(): HomeCatalog {
  return {
    trending: [...shows].sort((a, b) => b.year - a.year),
    anime: shows.filter((show) => show.type === "anime"),
    kdramas: shows.filter((show) => show.type === "kdrama"),
    cartoons: shows.filter((show) => show.type === "cartoon"),
    movies: shows.filter((show) => show.type === "movie"),
  };
}

export default async function Home() {
  return <HomePage catalog={getLocalCatalog()} />;
}
