import { NextRequest, NextResponse } from "next/server";
import { getRedis, normalizeQuery } from "@/lib/analytics";

interface SearchPayload {
  query?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SearchPayload;
    const query = normalizeQuery(body.query ?? "");

    if (query.length < 2) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const redis = getRedis();
    if (!redis) {
      return NextResponse.json({ ok: false, disabled: true }, { status: 200 });
    }

    await redis.zincrby("analytics:missing_searches", 1, query);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}