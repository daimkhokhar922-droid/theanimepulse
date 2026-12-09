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
  subtitleLanguage?: string;
  subtitleLabel?: string;
}

const subtitleLanguagePattern = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
const maxSubtitleBytes = 1024 * 1024;

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "untitled";
}

export async function POST(request: Request) {
  let body: CatalogUpload;
  let subtitleFile: File | null = null;
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    const formData = await request.formData().catch(() => null);
    if (!formData) return NextResponse.json({ error: "Invalid upload form." }, { status: 400 });
    const getValue = (name: string) => {
      const value = formData.get(name);
      return typeof value === "string" ? value.trim() : "";
    };
    const uploadedFile = formData.get("subtitleFile");
    if (uploadedFile && typeof uploadedFile !== "string" && uploadedFile.size > 0) subtitleFile = uploadedFile;

    body = {
      title: getValue("title"),
      kind: getValue("kind") as CatalogUpload["kind"],
      year: Number(getValue("year")),
      rating: getValue("rating"),
      language: getValue("language"),
      genre: getValue("genre"),
      description: getValue("description"),
      poster: getValue("poster"),
      backdrop: getValue("backdrop"),
      streamUrl: getValue("streamUrl"),
      streamType: getValue("streamType") as CatalogUpload["streamType"],
      duration: getValue("duration"),
      adminToken: getValue("adminToken"),
      subtitleLanguage: getValue("subtitleLanguage"),
      subtitleLabel: getValue("subtitleLabel"),
    };
  } else {
    const payload: unknown = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
    }
    body = payload as CatalogUpload;
  }

  const configuredToken = process.env.ADMIN_UPLOAD_TOKEN;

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

  if (body.kind !== "Movie" && body.kind !== "Series" && body.kind !== "Anime" && body.kind !== "K-Drama" && body.kind !== "Cartoons") {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  let subtitleContent: string | null = null;
  let subtitleUrl: string | undefined;
  if (subtitleFile) {
    if (!subtitleFile.name.toLowerCase().endsWith(".vtt") || subtitleFile.size > maxSubtitleBytes) {
      return NextResponse.json({ error: "Upload a WebVTT (.vtt) subtitle file no larger than 1 MB." }, { status: 400 });
    }

    const language = body.subtitleLanguage?.trim() ?? "";
    const label = body.subtitleLabel?.trim() ?? "";
    if (!subtitleLanguagePattern.test(language) || !label || label.length > 80) {
      return NextResponse.json({ error: "Enter a valid subtitle language code and a label of up to 80 characters." }, { status: 400 });
    }

    subtitleContent = (await subtitleFile.text()).replace(/^\uFEFF/, "");
    if (!/^WEBVTT(?:\s|$)/.test(subtitleContent)) {
      return NextResponse.json({ error: "The subtitle file must use WebVTT format and start with WEBVTT." }, { status: 400 });
    }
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
  const subtitles = subtitleFile ? [{
    label: body.subtitleLabel!.trim(),
    language: body.subtitleLanguage!.trim(),
    url: `/uploads/subtitles/${slug}.vtt`,
  }] : undefined;
  if (subtitleFile && subtitleContent !== null) {
    const subtitleDirectory = path.join(process.cwd(), "public", "uploads", "subtitles");
    await fs.mkdir(subtitleDirectory, { recursive: true });
    await fs.writeFile(path.join(subtitleDirectory, `${slug}.vtt`), subtitleContent, "utf8");
    subtitleUrl = `/uploads/subtitles/${slug}.vtt`;
    subtitles![0].url = subtitleUrl;
  }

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
          episodes: [{ number: 1, title: body.title.trim(), duration: body.duration?.trim() || "", streams: [stream], subtitles }],
        }]
      : [{
          number: 1,
          title: "Season 1",
          episodes: [{ number: 1, title: "Episode 1", duration: body.duration?.trim() || "", streams: [stream], subtitles }],
        }],
  };

  await fs.writeFile(dataPath, `${JSON.stringify([...existing, show], null, 2)}\n`, "utf8");

  return NextResponse.json({ ok: true, slug, kind: body.kind }, { status: 201 });
}
