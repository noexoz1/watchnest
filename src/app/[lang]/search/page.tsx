import type { Metadata } from "next";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { Pagination } from "@/components/media/Pagination";
import { formatNumber } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { searchMedia } from "@/lib/tmdb/tmdb";
import { PageTransition } from "@/components/motion/PageTransition";

export async function generateMetadata(): Promise<Metadata> {
  // Search result pages are thin, duplicate content for search engines.
  return { title: (await getText()).search.title, robots: { index: false, follow: true } };
}

export default async function SearchPage(props: PageProps<"/[lang]/search">) {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <Suspense
          fallback={
            <>
              <h1 className="mb-6 text-2xl font-semibold">{t.search.searching}</h1>
              <MediaGridSkeleton />
            </>
          }
        >
          <SearchResults searchParams={props.searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/[lang]/search">, "searchParams">) {
  const params = await searchParams;
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const query = (typeof params.q === "string" ? params.q : "").trim().slice(0, 100);
  const page = Math.max(1, Number(params.page) || 1);

  if (!query) {
    return (
      <>
        <h1 className="mb-2 text-2xl font-semibold">{t.search.title}</h1>
        <p className="text-muted">{t.search.hint}</p>
      </>
    );
  }

  const { results, totalPages, totalResults } = await searchMedia(query, page, locale);

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">{t.search.results(query)}</h1>
      <p className="mb-6 text-sm text-muted" aria-live="polite">
        {totalResults === 0 ? t.search.none : t.search.found(formatNumber(totalResults, locale))}
      </p>
      {results.length > 0 && <MediaGrid items={results} priority />}
      <Pagination pathname="/search" query={{ q: query }} page={page} totalPages={totalPages} />
    </>
  );
}
