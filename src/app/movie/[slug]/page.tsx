import { detailsMetadata, MediaDetailsPage } from "@/components/media/MediaDetailsPage";

export function generateMetadata({ params }: PageProps<"/movie/[slug]">) {
  return detailsMetadata("movie", params);
}

export default function MoviePage({ params }: PageProps<"/movie/[slug]">) {
  return <MediaDetailsPage mediaType="movie" params={params} />;
}
