import { NextResponse } from "next/server";
import { getShowBySlug } from "@/lib/catalog";

const viewerIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const episodeKeyPattern = /^s[1-9]\d*e[1-9]\d*$/i;

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && serviceKey ? { url, serviceKey } : null;
}

async function callSupabaseRpc<T>(
  functionName: string,
  args: Record<string, string | boolean>,
): Promise<T> {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase engagement storage is not configured.");

  const response = await fetch(`${config.url}/rest/v1/rpc/${functionName}`, {
    method: "POST",
    headers: {
      apikey: config.serviceKey,
      Authorization: `Bearer ${config.serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`Supabase RPC failed with status ${response.status}.`);
  const responseBody = await response.text();
  return (responseBody ? JSON.parse(responseBody) : null) as T;
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug || !getShowBySlug(slug)) return NextResponse.json({ error: "Title not found." }, { status: 404 });
  if (!getSupabaseConfig()) return NextResponse.json({ error: "Engagement storage is not configured." }, { status: 503 });

  try {
    const stats = await callSupabaseRpc<{ viewers: number; likes: number; percentage: number | null }>(
      "get_content_like_stats",
      { p_content_slug: slug },
    );
    return NextResponse.json(stats, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load engagement stats." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const payload = body as Record<string, unknown>;
  const { slug, viewerId, episodeKey, event } = payload;
  if (
    typeof slug !== "string" ||
    !getShowBySlug(slug) ||
    typeof viewerId !== "string" ||
    !viewerIdPattern.test(viewerId) ||
    typeof episodeKey !== "string" ||
    !episodeKeyPattern.test(episodeKey) ||
    (event !== "started" && event !== "completed")
  ) {
    return NextResponse.json({ error: "Invalid engagement event." }, { status: 400 });
  }
  if (!getSupabaseConfig()) return NextResponse.json({ error: "Engagement storage is not configured." }, { status: 503 });

  try {
    await callSupabaseRpc("record_content_engagement", {
      p_content_slug: slug,
      p_viewer_id: viewerId,
      p_episode_key: episodeKey,
      p_completed: event === "completed",
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to record engagement." }, { status: 502 });
  }
}