import { NextRequest, NextResponse } from "next/server";
import { getRedis, normalizeSlug } from "@/lib/analytics";

interface ViewPayload {
  slug?: string;
  title?: string;
  type?: string;
  sessionId?: string;
  countView?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ViewPayload;
    const slug = normalizeSlug(body.slug ?? "");
    const sessionId = (body.sessionId ?? "").trim().slice(0, 80);

    if (!slug || !sessionId) {
      return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
    }

    const redis = getRedis();
    if (!redis) {
      return NextResponse.json({ ok: false, disabled: true }, { status: 200 });
    }

    const title = (body.title ?? slug).trim().slice(0, 120);
    const type = (body.type ?? "movie").trim().slice(0, 30);

    const pipe = redis.pipeline();
    pipe.hset(`analytics:show:${slug}`, {
      slug,
      title,
      type,
      updatedAt: Date.now(),
    });

    // Live viewer heartbeat (expires in 75 seconds)
    pipe.set(`analytics:live:${sessionId}`, JSON.stringify({ slug, title, type }), {
      ex: 75,
    });

    if (body.countView) {
      pipe.zincrby("analytics:views", 1, slug);
      pipe.incr("analytics:total_views");
      pipe.pfadd(`analytics:reach:${slug}`, sessionId);
      pipe.pfadd("analytics:reach_total", sessionId);
    }

    await pipe.exec();

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}