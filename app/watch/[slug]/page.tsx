import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RecommendedRow from "@/components/RecommendedRow";
import SiteFrame from "@/components/SiteFrame";
import VideoPlayer from "@/components/VideoPlayer";
import {
  getEpisode,
  getRecommendedShows,
  getShowBySlug,
  getWatchUrl,
} from "@/lib/catalog";

const siteUrl = "https://themoviesclub.vercel.app";
const siteName = "The Movies Club";

interface WatchPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ season?: string; episode?: string }>;
}

export async function generateMetadata({ params, searchParams }: WatchPageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const show = getShowBySlug(slug);
  if (!show) {
    return {
      title: "Title Not Found",
      robots: { index: false, follow: false },
    };
  }

  const seasonNumber = Number(query.season) || show.seasons[0]?.seasonNumber || 1;
  const episodeNumber = Number(query.episode) || 1;
  const episode = getEpisode(show, seasonNumber, episodeNumber);
  if (!episode) {
    return {
      title: "Episode Not Found",
      robots: { index: false, follow: false },
    };
  }

  const isMovie = show.type === "movie";
  const episodeLabel = isMovie
    ? show.title
    : `${show.title} - S${seasonNumber}E${episodeNumber} (${episode.title})`;
  const title = `Watch ${episodeLabel} (${show.year}) ${show.language}`;
  const description = `${show.description} Watch ${episodeLabel} in ${show.language} online on ${siteName}.`;
  const canonicalUrl = getWatchUrl(show, seasonNumber, episodeNumber);
  const shareImage = episode.thumbnail || show.bannerImage || show.posterImage;
  const hasStream = episode.streams.length > 0;

  return {
    title,
    description,
    keywords: [
      show.title,
      episode.title,
      show.language,
      ...show.genres,
      "watch online",
      siteName,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "video.other",
      url: canonicalUrl,
      siteName,
      title: `${title} | ${siteName}`,
      description,
      images: shareImage ? [{ url: shareImage, alt: episodeLabel }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteName}`,
      description,
      images: shareImage ? [shareImage] : undefined,
    },
    robots: {
      index: hasStream,
      follow: true,
    },
  };
}

export default async function WatchPage({ params, searchParams }: WatchPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const show = getShowBySlug(slug);
  if (!show) notFound();

  const seasonNumber = Number(query.season) || show.seasons[0]?.seasonNumber || 1;
  const episodeNumber = Number(query.episode) || 1;
  const episode = getEpisode(show, seasonNumber, episodeNumber);
  if (!episode) notFound();

  const isMovie = show.type === "movie";
  const pageUrl = `${siteUrl}${getWatchUrl(show, seasonNumber, episodeNumber)}`;
  const mediaName = isMovie
    ? show.title
    : `${show.title} Season ${seasonNumber} Episode ${episodeNumber} - ${episode.title}`;
  const thumbnailUrl = episode.thumbnail || show.bannerImage || show.posterImage;
  const recommendations = getRecommendedShows(show, 50);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        name: `${mediaName} (${show.language})`,
        description: show.description,
        thumbnailUrl: thumbnailUrl ? [thumbnailUrl] : undefined,
        uploadDate: `${show.year}-01-01`,
        inLanguage: show.language,
        genre: show.genres,
        url: pageUrl,
        embedUrl: pageUrl,
      },
      {
        "@type": isMovie ? "Movie" : "TVSeries",
        name: show.title,
        description: show.description,
        genre: show.genres,
        datePublished: String(show.year),
        inLanguage: show.language,
        image: show.bannerImage || show.posterImage || undefined,
        url: `${siteUrl}${getWatchUrl(show)}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteFrame className="watch-shell">
        <VideoPlayer initialEpisode={episodeNumber} initialSeason={seasonNumber} show={show} />
        <RecommendedRow shows={recommendations} title="Recommended for You" />
      </SiteFrame>
    </>
  );
}
