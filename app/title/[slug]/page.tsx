import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ShowDetails from "@/components/ShowDetails";
import { getShowBySlug, shows } from "@/lib/catalog";
import { absoluteAssetUrl, absoluteUrl, cleanMetaDescription, safeJsonLd, siteName } from "@/lib/site";

export function generateStaticParams() {
  return shows.map((show) => ({ slug: show.slug }));
}

interface TitlePageProps {
  params: Promise<{ slug: string }>;
}

function getTypeLabel(type: string): string {
  if (type === "kdrama") return "K-Drama";
  if (type === "cartoon") return "Cartoon";
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export async function generateMetadata({ params }: TitlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const show = getShowBySlug(slug);

  if (!show) {
    return {
      title: "Title Not Found",
      robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    };
  }

  const typeLabel = getTypeLabel(show.type);
  const title = `${show.title}${show.year ? ` (${show.year})` : ""} – ${typeLabel} Details & Episodes`;
  const genreText = show.genres.length ? ` Genres: ${show.genres.join(", ")}.` : "";
  const description = cleanMetaDescription(
    `${show.description} Explore ${show.title} on ${siteName}: ${show.language}, ${typeLabel}, ${show.year || "release year unavailable"}.${genreText}`,
  );
  const canonical = `/title/${encodeURIComponent(show.slug)}`;
  const image = show.bannerImage || show.posterImage;
  const imageUrl = image ? (image.startsWith("http") ? image : absoluteUrl(image)) : undefined;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: absoluteUrl(canonical),
      siteName,
      title: `${title} | ${siteName}`,
      description,
      images: imageUrl ? [{ url: imageUrl, alt: `${show.title} backdrop` }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteName}`,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
  };
}

export default async function TitlePage({ params }: TitlePageProps) {
  const { slug } = await params;
  const show = getShowBySlug(slug);
  if (!show) notFound();

  const pageUrl = absoluteUrl(`/title/${encodeURIComponent(show.slug)}`);
  const episodeCount = show.seasons.reduce((total, season) => total + season.episodes.length, 0);
  const schemaType = show.type === "movie" ? "Movie" : episodeCount > 1 ? "TVSeries" : "CreativeWork";
  const imageUrls = [show.posterImage, show.bannerImage]
    .map((image) => absoluteAssetUrl(image))
    .filter((image): image is string => Boolean(image));
  const titleStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": schemaType,
        "@id": `${pageUrl}#title`,
        name: show.title,
        description: show.description,
        url: pageUrl,
        ...(imageUrls.length ? { image: imageUrls } : {}),
        ...(show.genres.length ? { genre: show.genres } : {}),
        ...(show.year ? { datePublished: String(show.year) } : {}),
        ...(schemaType === "TVSeries"
          ? { numberOfSeasons: show.seasons.length, numberOfEpisodes: episodeCount }
          : {}),
        mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Explore", item: absoluteUrl("/explore") },
          { "@type": "ListItem", position: 3, name: show.title, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(titleStructuredData) }}
      />
      <ShowDetails show={show} />
    </>
  );
}
