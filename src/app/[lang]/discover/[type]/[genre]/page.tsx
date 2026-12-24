import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { Pagination } from "@/components/media/Pagination";
import { formatNumber, pageAlternates } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { discoverMedia, getGenres } from "@/lib/tmdb/tmdb";
import type { MediaType } from "@/lib/tmdb/types";
import { ChipScroller } from "@/components/discover/ChipScroller";
import { FilterTabs, parsePage, parseSort, SORTS } from "@/components/discover/FilterTabs";
import { ListTransition } from "@/components/motion/ListTransition";
import { PageTransition } from "@/components/motion/PageTransition";

// One page per genre, e.g. /discover/movie/science-fiction. The genre is part
// of the path (not ?genre=878) so each genre is a real, indexable page with
// its own title; the order and page number are query parameters because they
// only reshuffle the same list.

type Props = PageProps<"/[lang]/discover/[type]/[genre]">;

// Every genre page is prerendered at build time.
export async function generateStaticParams() {
  const types: MediaType[] = ["movie", "tv"];
  const lists = await Promise.all(types.map(async (type) => ({ type, genres: await getGenres(type, "en") })));
  return lists.flatMap(({ type, genres }) => genres.map((genre) => ({ type, genre: genre.slug })));
}

async function loadGenre(params: Props["params"]) {
  const { type, genre: slug } = await params;
  if (type !== "movie" && type !== "tv") notFound();
  const genres = await getGenres(type, await getLocale());
  const genre = genres.find((g) => g.slug === slug);
  if (!genre) notFound();
  return { mediaType: type as MediaType, genre, genres };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mediaType, genre } = await loadGenre(params);
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const title = t.discover.genrePage(genre.name, mediaType);
  return {
    title,
    description: t.discover.genreDescription(title),
    // Sorted and paged versions show the same genre; point search engines at the main one.
    alternates: pageAlternates(`/discover/${mediaType}/${genre.slug}`, locale),
  };
}

export default function GenrePage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <Suspense fallback={<div className="h-40" aria-hidden />}>
          <GenreHeader params={params} />
        </Suspense>
        <Suspense fallback={<MediaGridSkeleton />}>
          <GenreResults params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function GenreHeader({ params }: Pick<Props, "params">) {
  const { mediaType, genre, genres } = await loadGenre(params);
  const t = await getText();

  return (
    <>
      <Link href="/discover" className="text-sm text-muted underline-offset-2 hover:text-foreground hover:underline">
        {t.discover.allGenres}
      </Link>
      <h1 className="mt-2 font-display text-5xl tracking-wide sm:text-6xl">{t.discover.genrePage(genre.name, mediaType)}</h1>

      {/* Quick switch to another genre of the same type. Scrolls sideways on phones. */}
      <ChipScroller className="mt-3" label={t.discover.genres[mediaType]} current={genre.slug}>
        <ul className="flex gap-2">
          {genres.map((g) => {
            const current = g.id === genre.id;
            return (
              <li key={g.id} className="shrink-0">
                <Link
                  href={`/discover/${mediaType}/${g.slug}`}
                  aria-current={current ? "page" : undefined}
                  className={`block rounded-full border px-3 py-1.5 text-sm ${
                    current
                      ? "border-accent bg-accent font-medium text-on-accent"
                      : "border-line-strong hover:bg-surface-2"
                  }`}
                >
                  {g.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </ChipScroller>
    </>
  );
}

async function GenreResults({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ mediaType, genre }, query] = await Promise.all([loadGenre(params), searchParams]);
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const sort = parseSort(query.sort);
  const page = parsePage(query.page);
  const { results, totalPages, totalResults } = await discoverMedia(mediaType, { genre: genre.id }, sort, page, locale);
  const pathname = `/discover/${mediaType}/${genre.slug}`;

  return (
    <>
      <div className="mb-6 mt-4 flex flex-wrap items-center justify-between gap-3">
        <FilterTabs
          label={t.sortBy}
          options={SORTS.map((key) => ({
            key,
            label: t.sort[key],
            href: key === "popular" ? pathname : { pathname, query: { sort: key } },
            current: key === sort,
          }))}
        />
        <p className="text-sm text-muted">{t.titles(formatNumber(totalResults, locale), totalResults === 1)}</p>
      </div>

      <ListTransition listKey={`${genre.slug}-${sort}-${page}`}>
        {results.length > 0 ? (
          <MediaGrid items={results} priority />
        ) : (
          <p className="text-muted">{t.discover.empty}</p>
        )}
      </ListTransition>
      <Pagination
        pathname={pathname}
        query={sort === "popular" ? {} : { sort }}
        page={page}
        totalPages={totalPages}
      />
    </>
  );
}
