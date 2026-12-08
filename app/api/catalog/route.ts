import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

interface CatalogUpload {
  title: string;
  kind: "Movie" | "Series" | "Anime" | "K-Drama" | "Cartoons";
  year: number;
  rating: string;
  language: string;
  genre: string;
  description: string;
  poster: string;
  backdrop: string;
  streamUrl: string;
  streamType: "mp4" | "hls";
  duration: string;
  adminToken?: string;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "untitled";
}

export async function POST(request: Request) {
  const configuredToken = process.env.ADMIN_UPLOAD_TOKEN;
  const body = (await request.json()) as CatalogUpload;

  if (configuredToken) {
    const suppliedToken = request.headers.get("x-admin-token") ?? body.adminToken;
    if (suppliedToken !== configuredToken) {
      return NextResponse.json({ error: "Invalid admin token." }, { status: 401 });
    }
  }

  const required = [body.title, body.year, body.streamUrl, body.poster];
  if (required.some((value) => value === undefined || value === null || String(value).trim() === "")) {
    return NextResponse.json({ error: "Title, year, poster, and stream URL are required." }, { status: 400 });
  }

  if (body.streamType !== "mp4" && body.streamType !== "hls") {
    return NextResponse.json({ error: "Invalid stream type." }, { status: 400 });
  }

  const dataPath = path.join(process.cwd(), "data", "shows.json");
  const existing = JSON.parse(await fs.readFile(dataPath, "utf8")) as Array<Record<string, unknown>>;
  const slug = `${slugify(body.title)}-${slugify(body.kind)}`;

  if (existing.some((show) => show.slug === slug || show.id === slug)) {
    return NextResponse.json({ error: "A title with this name and category already exists." }, { status: 409 });
  }

  const isMovie = body.kind === "Movie";
  const stream = {
    serverName: "Primary",
    type: body.streamType,
    url: body.streamUrl.trim(),
  };

  const show = {
    id: slug,
    slug,
    title: body.title.trim(),
    kind: body.kind,
    Backdrop: body.backdrop?.trim() || body.poster.trim(),
    Poster: body.poster.trim(),
    genres: body.genre?.split(",").map((item) => item.trim()).filter(Boolean) ?? [],
    year: Number(body.year),
    rating: body.rating?.trim() || "NR",
    language: body.language?.trim() || "Original audio",
    description: body.description?.trim() || "No description is available yet.",
    seasons: isMovie
      ? [{
          number: 1,
          title: "Full Movie",
          episodes: [{ number: 1, title: body.title.trim(), duration: body.duration?.trim() || "", streams: [stream] }],
        }]
      : [{
          number: 1,
          title: "Season 1",
          episodes: [{ number: 1, title: "Episode 1", duration: body.duration?.trim() || "", streams: [stream] }],
        }],
  };

  await fs.writeFile(dataPath, `${JSON.stringify([...existing, show], null, 2)}\n`, "utf8");

  return NextResponse.json({ ok: true, slug, kind: body.kind }, { status: 201 });
}
