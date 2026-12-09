import { NextResponse } from "next/server";
import { getShowBySlug } from "@/lib/catalog";

const viewerIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface ContentReview {
  rating: number;
  review: string;
  createdAt: string;
}

interface ContentReviewCollection {
  averageRating: number | null;
  reviewCount: number;
  reviews: ContentReview[];
  myReview: ContentReview | null;
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && serviceKey ? { url, serviceKey } : null;
}

async function callSupabaseRpc<T>(functionName: string, args: Record<string, string | number>): Promise<T> {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase review storage is not configured.");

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

function hasReviewStorage() {
  return Boolean(getSupabaseConfig());
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const slug = query.get("slug")?.trim();
  const viewerId = query.get("viewerId");
  if (!slug || !getShowBySlug(slug)) return NextResponse.json({ error: "Title not found." }, { status: 404 });
  if (!viewerId || !viewerIdPattern.test(viewerId)) return NextResponse.json({ error: "Invalid viewer ID." }, { status: 400 });
  if (!hasReviewStorage()) return NextResponse.json({ error: "Review storage is not configured." }, { status: 503 });

  try {
    const reviews = await callSupabaseRpc<ContentReviewCollection>("get_content_reviews", {
      p_content_slug: slug,
      p_viewer_id: viewerId,
    });
    return NextResponse.json(reviews, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load reviews." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const payload = body as Record<string, unknown>;
  const { slug, viewerId, rating } = payload;
  const review = typeof payload.review === "string" ? payload.review.trim() : "";
  if (
    typeof slug !== "string" ||
    !getShowBySlug(slug) ||
    typeof viewerId !== "string" ||
    !viewerIdPattern.test(viewerId) ||
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    review.length < 1 ||
    review.length > 500
  ) {
    return NextResponse.json({ error: "Provide a valid title, viewer ID, 1-5 star rating, and review under 500 characters." }, { status: 400 });
  }
  if (!hasReviewStorage()) return NextResponse.json({ error: "Review storage is not configured." }, { status: 503 });

  try {
    await callSupabaseRpc("upsert_content_review", {
      p_content_slug: slug,
      p_viewer_id: viewerId,
      p_rating: rating,
      p_review: review,
    });
    const reviews = await callSupabaseRpc<ContentReviewCollection>("get_content_reviews", {
      p_content_slug: slug,
      p_viewer_id: viewerId,
    });
    return NextResponse.json(reviews, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to save review." }, { status: 502 });
  }
}