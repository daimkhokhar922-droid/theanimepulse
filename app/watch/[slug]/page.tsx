import { notFound } from "next/navigation";
import VideoPlayer from "@/components/VideoPlayer";
import { getEpisode, getShowBySlug } from "@/lib/catalog";

interface WatchPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ season?: string; episode?: string }>;
}

export default async function WatchPage({ params, searchParams }: WatchPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const show = getShowBySlug(slug);
  if (!show) notFound();

  const seasonNumber = Number(query.season) || show.seasons[0]?.seasonNumber || 1;
  const episodeNumber = Number(query.episode) || 1;
  const episode = getEpisode(show, seasonNumber, episodeNumber);
  if (!episode) notFound();

  return <VideoPlayer initialEpisode={episodeNumber} initialSeason={seasonNumber} show={show} />;
}