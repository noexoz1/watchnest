import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { pageAlternates } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { discoverMedia, getGenres } from "@/lib/tmdb/tmdb";
import type { MediaType } from "@/lib/tmdb/types";
import { tmdbImage } from "@/lib/tmdb/urls";
import { PageTransition } from "@/components/motion/PageTransition";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return {
    title: t.discover.metaTitle,
    description: t.discover.metaDescription,
    alternates: pageAlternates("/discover", locale),
  };
}

export default async function DiscoverPage() {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">{t.nav.discover}</h1>
        <p className="mt-2 text-muted">{t.discover.text}</p>

        <div className="mt-10 flex flex-col gap-12">
          <Suspense fallback={<TilesSkeleton />}>
            <GenreTiles mediaType="movie" />
          </Suspense>
          <Suspense fallback={<TilesSkeleton />}>
            <GenreTiles mediaType="tv" />
          </Suspense>
        </div>
      </div>
    </PageTransition>
  );
}

async function GenreTiles({ mediaType }: { mediaType: MediaType }) {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const genres = await getGenres(mediaType, locale);
  // Each tile shows the backdrop of the genre's most popular title. These are
  // the same cached requests the genre pages make for their first page.
  const lists = await Promise.all(
    genres.map((genre) => discoverMedia(mediaType, { genre: genre.id }, "popular", 1, locale)),
  );
  // A hit film is often top of several genres; skip titles already used on
  // another tile so every tile looks different.
  const used = new Set<number>();
  const covers = lists.map(({ results }) => {
    const pick = results.find((item) => item.backdropPath && !used.has(item.id));
    if (!pick) return null;
    used.add(pick.id);
    return tmdbImage(pick.backdropPath, "w780");
  });

  return (
    <section aria-labelledby={`${mediaType}-genres`}>
      <h2 id={`${mediaType}-genres`} className="mb-4 font-display text-3xl tracking-wide sm:text-4xl">
        {t.types[mediaType]}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {genres.map((genre, i) => (
          <li key={genre.id} data-reveal>
            <Link
              href={`/discover/${mediaType}/${genre.slug}`}
              className="group relative flex aspect-video items-end overflow-hidden rounded-xl bg-surface-2 p-3 focus-visible:ring-2 focus-visible:ring-focus"
            >
              {covers[i] && (
                <Image
                  src={covers[i]}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 270px, (min-width: 640px) 30vw, 45vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
              )}
              {/* Dark gradient: keeps the white label readable on any photo. */}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10" />
              <span className="relative font-display text-2xl leading-none tracking-wide text-white sm:text-3xl">
                {genre.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TilesSkeleton() {
  return (
    <div aria-hidden>
      <div className="mb-4 h-9 w-32 animate-pulse rounded bg-surface-2" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
