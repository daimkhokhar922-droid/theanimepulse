import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RecommendedRow from "@/components/RecommendedRow";
import SiteFrame from "@/components/SiteFrame";
import VideoPlayer from "@/components/VideoPlayer";
import { absoluteUrl, cleanMetaDescription, safeJsonLd, siteName } from "@/lib/site";
import {
  getEpisode,
  getRecommendedShows,
  getShowBySlug,
  getWatchUrl,
} from "@/lib/catalog";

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
      robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    };
  }

  const seasonNumber = Number(query.season) || show.seasons[0]?.seasonNumber || 1;
  const episodeNumber = Number(query.episode) || 1;
  const episode = getEpisode(show, seasonNumber, episodeNumber);
  if (!episode) {
    return {
      title: "Episode Not Found",
      robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    };
  }

  const isMovie = show.type === "movie";
  const episodeLabel = isMovie
    ? show.title
    : `${show.title} - S${seasonNumber}E${episodeNumber} (${episode.title})`;
  const title = `Watch ${episodeLabel} (${show.year}) ${show.language}`;
  const description = cleanMetaDescription(`${show.description} Explore ${episodeLabel}, ${show.language}, on ${siteName}.`);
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
      url: absoluteUrl(canonicalUrl),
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
      googleBot: { index: hasStream, follow: true, "max-image-preview": "large" },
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
  const pagePath = getWatchUrl(show, seasonNumber, episodeNumber);
  const pageUrl = absoluteUrl(pagePath);
  const mediaName = isMovie
    ? show.title
    : `${show.title} Season ${seasonNumber} Episode ${episodeNumber} - ${episode.title}`;
  const thumbnailUrl = episode.thumbnail || show.bannerImage || show.posterImage;
  const episodeCount = show.seasons.reduce((total, season) => total + season.episodes.length, 0);
  const isSeriesEpisode = !isMovie && episodeCount > 1;
  const recommendations = getRecommendedShows(show, 50);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: mediaName,
    description: show.description,
    url: pageUrl,
    primaryImageOfPage: thumbnailUrl || undefined,
    mainEntity: isMovie
      ? {
          "@type": "Movie",
          name: show.title,
          description: show.description,
          image: show.bannerImage || show.posterImage || undefined,
          genre: show.genres,
          inLanguage: show.language,
          url: absoluteUrl(`/title/${encodeURIComponent(show.slug)}`),
        }
      : isSeriesEpisode
        ? {
            "@type": "TVEpisode",
            name: mediaName,
            description: episode.description || show.description,
            episodeNumber,
            inLanguage: show.language,
            partOfSeason: {
              "@type": "TVSeason",
              seasonNumber,
              partOfSeries: { "@type": "TVSeries", name: show.title },
            },
            partOfSeries: {
              "@type": "TVSeries",
              name: show.title,
              url: absoluteUrl(`/title/${encodeURIComponent(show.slug)}`),
            },
            thumbnailUrl: thumbnailUrl || undefined,
          }
        : {
            "@type": "CreativeWork",
            name: mediaName,
            description: episode.description || show.description,
            image: thumbnailUrl || undefined,
            inLanguage: show.language,
          },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <SiteFrame className="watch-shell">
        <VideoPlayer initialEpisode={episodeNumber} initialSeason={seasonNumber} show={show} />
        <RecommendedRow shows={recommendations} title="Recommended for You" />
      </SiteFrame>
    </>
  );
}
