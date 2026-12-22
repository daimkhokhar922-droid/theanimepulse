import { NextResponse } from "next/server";
import { getRedis } from "@/lib/analytics";

export const dynamic = "force-dynamic";

interface LiveEntry {
  slug: string;
  title: string;
  type: string;
}

export async function GET() {
  const redis = getRedis();
  if (!redis) {
    return NextResponse.json({
      configured: false,
      liveCount: 0,
      totalViews: 0,
      totalReach: 0,
      liveNow: [],
      topShows: [],
      missingSearches: [],
    });
  }

  const [totalViewsRaw, totalReachRaw, topViewPairs, missingPairs, liveKeys] =
    await Promise.all([
      redis.get<number>("analytics:total_views"),
      redis.pfcount("analytics:reach_total"),
      redis.zrange<(string | number)[]>("analytics:views", 0, 14, {
        rev: true,
        withScores: true,
      }),
      redis.zrange<(string | number)[]>("analytics:missing_searches", 0, 14, {
        rev: true,
        withScores: true,
      }),
      redis.keys("analytics:live:*"),
    ]);

  const parseSorted = (raw: (string | number)[]) => {
    const list: Array<{ key: string; score: number }> = [];
    for (let i = 0; i < raw.length; i += 2) {
      list.push({
        key: String(raw[i] ?? ""),
        score: Number(raw[i + 1] ?? 0),
      });
    }
    return list;
  };

  const topParsed = parseSorted(topViewPairs);
  const missingParsed = parseSorted(missingPairs);

  const liveMap = new Map<string, { slug: string; title: string; type: string; viewers: number }>();
  if (liveKeys.length > 0) {
    const liveValues = await redis.mget<(string | LiveEntry | null)[]>(...liveKeys);
    for (const item of liveValues) {
      if (!item) continue;
      const parsed: LiveEntry = typeof item === "string" ? JSON.parse(item) : item;
      const existing = liveMap.get(parsed.slug);
      if (existing) {
        existing.viewers += 1;
      } else {
        liveMap.set(parsed.slug, {
          slug: parsed.slug,
          title: parsed.title,
          type: parsed.type,
          viewers: 1,
        });
      }
    }
  }

  const topShows = await Promise.all(
    topParsed.map(async ({ key, score }) => {
      const [meta, reach] = await Promise.all([
        redis.hgetall<Record<string, string>>(`analytics:show:${key}`),
        redis.pfcount(`analytics:reach:${key}`),
      ]);
      return {
        slug: key,
        title: meta?.title || key,
        type: meta?.type || "movie",
        views: score,
        reach: Number(reach || 0),
      };
    }),
  );

  return NextResponse.json({
    configured: true,
    liveCount: liveKeys.length,
    totalViews: Number(totalViewsRaw || 0),
    totalReach: Number(totalReachRaw || 0),
    liveNow: Array.from(liveMap.values()).sort((a, b) => b.viewers - a.viewers),
    topShows,
    missingSearches: missingParsed.map((m) => ({ query: m.key, count: m.score })),
  });
}