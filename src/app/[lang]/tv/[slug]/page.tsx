import { detailsMetadata, MediaDetailsPage } from "@/components/media/MediaDetailsPage";

export function generateMetadata({ params }: PageProps<"/[lang]/tv/[slug]">) {
  return detailsMetadata("tv", params);
}

export default function SeriesPage({ params }: PageProps<"/[lang]/tv/[slug]">) {
  return <MediaDetailsPage mediaType="tv" params={params} />;
}
