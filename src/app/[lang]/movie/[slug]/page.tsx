import { detailsMetadata, MediaDetailsPage } from "@/components/media/MediaDetailsPage";

export function generateMetadata({ params }: PageProps<"/[lang]/movie/[slug]">) {
  return detailsMetadata("movie", params);
}

export default function MoviePage({ params }: PageProps<"/[lang]/movie/[slug]">) {
  return <MediaDetailsPage mediaType="movie" params={params} />;
}
