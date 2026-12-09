import { NextResponse } from "next/server";
import { getEpisode, getShowBySlug } from "@/lib/catalog";

export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const show = getShowBySlug(query.get("slug") ?? "");
  const seasonNumber = Number(query.get("season"));
  const episodeNumber = Number(query.get("episode"));
  const trackIndex = Number(query.get("track"));
  const episode = show && getEpisode(show, seasonNumber, episodeNumber);
  const track = episode?.subtitles?.[trackIndex];

  if (!track?.url.trim()) {
    return NextResponse.json({ error: "Subtitle not found." }, { status: 404 });
  }

  let subtitleUrl: URL;
  try {
    subtitleUrl = new URL(track.url);
  } catch {
    return NextResponse.json({ error: "Invalid subtitle configuration." }, { status: 500 });
  }

  if (subtitleUrl.protocol !== "https:" || !/(^|\.)archive\.org$/i.test(subtitleUrl.hostname)) {
    return NextResponse.json({ error: "Subtitle host is not allowed." }, { status: 403 });
  }

  try {
    const upstream = await fetch(subtitleUrl, { cache: "no-store" });
    const finalHost = new URL(upstream.url).hostname;
    if (!upstream.ok || !/(^|\.)archive\.org$/i.test(finalHost)) {
      return NextResponse.json({ error: "The configured subtitle is unavailable." }, { status: 502 });
    }

    const source = (await upstream.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const cues = source.replace(
      /^(\d{2}:\d{2}:\d{2}),(\d{3})\s+-->\s+(\d{2}:\d{2}:\d{2}),(\d{3})(.*)$/gm,
      "$1.$2 --> $3.$4$5",
    );
    const webVtt = /^WEBVTT(?:\s|$)/i.test(cues) ? cues : `WEBVTT\n\n${cues}`;

    return new Response(webVtt, {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Content-Type": "text/vtt; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to reach the configured subtitle." }, { status: 502 });
  }
}