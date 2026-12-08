import { notFound } from "next/navigation";
import ShowDetails from "@/components/ShowDetails";
import { getShowBySlug, shows } from "@/lib/catalog";

export function generateStaticParams() {
  return shows.map((show) => ({ slug: show.slug }));
}

export default async function TitlePage({ params }: PageProps<"/title/[slug]">) {
  const { slug } = await params;
  const show = getShowBySlug(slug);
  if (!show) notFound();

  return <ShowDetails show={show} />;
}
