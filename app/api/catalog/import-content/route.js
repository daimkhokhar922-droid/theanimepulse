import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const tmdbId = searchParams.get("tmdbId");
  const type = searchParams.get("type") || "movie"; // 'movie' ya 'tv'
  const season = searchParams.get("season") || "1";
  const episode = searchParams.get("episode") || "1";

  if (!tmdbId) {
    return NextResponse.json(
      { error: "tmdbId parameter zaroori hai (e.g. ?tmdbId=550&type=movie)" },
      { status: 400 }
    );
  }

  try {
    // 1. TMDB se Metadata fetch karein
    const tmdbRes = await fetch(
      `https://api.themoviedb.org/3/${type}/${tmdbId}?api_key=${process.env.TMDB_API_KEY}&language=en-US`,
      { cache: "no-store" }
    );

    if (!tmdbRes.ok) {
      throw new Error(`TMDB Error: ${tmdbRes.status}`);
    }
    const tmdbData = await tmdbRes.json();

    // 2. Nexstream API se Stream/Source fetch karein
    // Note: Apne Nexstream docs ke mutabiq exact endpoint path adjust karein
    const nexstreamEndpoint =
      type === "tv"
        ? `${process.env.NEXSTREAM_BASE_URL}/tv/${tmdbId}/${season}/${episode}`
        : `${process.env.NEXSTREAM_BASE_URL}/movie/${tmdbId}`;

    const streamRes = await fetch(nexstreamEndpoint, {
      headers: {
        "Content-Type": "application/json",
        ...(process.env.NEXSTREAM_API_KEY && {
          Authorization: `Bearer ${process.env.NEXSTREAM_API_KEY}`,
        }),
      },
      cache: "no-store",
    });

    const streamData = streamRes.ok ? await streamRes.json() : null;

    // 3. Dono ko merge karke clean object taiyar karein
    const mergedContent = {
      tmdbId: tmdbData.id,
      type,
      title: tmdbData.title || tmdbData.name,
      overview: tmdbData.overview,
      poster: tmdbData.poster_path
        ? `https://image.tmdb.org/t/p/w500${tmdbData.poster_path}`
        : null,
      backdrop: tmdbData.backdrop_path
        ? `https://image.tmdb.org/t/p/original${tmdbData.backdrop_path}`
        : null,
      releaseDate: tmdbData.release_date || tmdbData.first_air_date,
      rating: tmdbData.vote_average,
      genres: tmdbData.genres?.map((g) => g.name) || [],
      stream: streamData, // Yahan Nexstream ka link/sources aa jayenge
    };

    return NextResponse.json({ success: true, data: mergedContent });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}