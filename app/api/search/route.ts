import { NextRequest } from "next/server";
import { shows } from "@/lib/catalog";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  if (query.length < 2) return Response.json({ items: [], total: 0 });

  const matches = shows.filter((show) => {
    const searchable = `${show.title} ${show.description} ${show.genres.join(" ")} ${show.type} ${show.language} ${show.year} ${show.status || ""}`.toLowerCase();
    return searchable.includes(query);
  });

  const items = matches.slice(0, 8).map(({ id, slug, title, type, year, language, posterImage, bannerImage }) => ({
    id,
    slug,
    title,
    type,
    year,
    language,
    posterImage,
    bannerImage,
  }));

  return Response.json({ items, total: matches.length }, {
    headers: { "Cache-Control": "no-store" },
  });
}