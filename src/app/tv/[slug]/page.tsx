import { detailsMetadata, MediaDetailsPage } from "@/components/media/MediaDetailsPage";

export function generateMetadata({ params }: PageProps<"/tv/[slug]">) {
  return detailsMetadata("tv", params);
}

export default function SeriesPage({ params }: PageProps<"/tv/[slug]">) {
  return <MediaDetailsPage mediaType="tv" params={params} />;
}
