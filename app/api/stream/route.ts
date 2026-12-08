import { NextResponse } from "next/server";
import { getEpisode, getShowBySlug } from "@/lib/catalog";

const allowedHosts = new Set(
  (process.env.STREAM_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean),
);

async function forwardStream(request: Request, headOnly = false): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const show = getShowBySlug(query.get("slug") ?? "");
  const seasonNumber = Number(query.get("season")) || 1;
  const episodeNumber = Number(query.get("episode")) || 1;
  const serverIndex = Number(query.get("server")) || 0;
  const episode = show && getEpisode(show, seasonNumber, episodeNumber);
  const stream = episode?.streams[serverIndex];

  if (!stream) return NextResponse.json({ error: "Stream not found." }, { status: 404 });

  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(stream.url);
  } catch {
    return NextResponse.json({ error: "Invalid stream configuration." }, { status: 500 });
  }

  if (upstreamUrl.protocol !== "https:" || !allowedHosts.has(upstreamUrl.hostname.toLowerCase())) {
    return NextResponse.json({ error: "Stream host is not allowed." }, { status: 403 });
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: headOnly ? "HEAD" : "GET",
      headers: request.headers.get("range") ? { Range: request.headers.get("range")! } : undefined,
      redirect: "manual",
      cache: "no-store",
    });

    if (![200, 206, 416].includes(upstream.status) || upstream.status >= 300) {
      return NextResponse.json({ error: "The configured stream is unavailable." }, { status: 502 });
    }

    const headers = new Headers({
      "Accept-Ranges": upstream.headers.get("accept-ranges") ?? "bytes",
      "Cache-Control": "private, no-store",
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    for (const header of ["content-length", "content-range", "last-modified", "etag"]) {
      const value = upstream.headers.get(header);
      if (value) headers.set(header, value);
    }

    return new Response(headOnly ? null : upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "Unable to reach the configured stream." }, { status: 502 });
  }
}

export function GET(request: Request): Promise<Response> {
  return forwardStream(request);
}

export function HEAD(request: Request): Promise<Response> {
  return forwardStream(request, true);
}