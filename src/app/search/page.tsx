import type { Metadata } from "next";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { Pagination } from "@/components/media/Pagination";
import { searchMedia } from "@/lib/tmdb/tmdb";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Search",
  // Search result pages are thin, duplicate content for search engines.
  robots: { index: false, follow: true },
};

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <Suspense
          fallback={
            <>
              <h1 className="mb-6 text-2xl font-semibold">Searching…</h1>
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

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const query = (typeof params.q === "string" ? params.q : "").trim().slice(0, 100);
  const page = Math.max(1, Number(params.page) || 1);

  if (!query) {
    return (
      <>
        <h1 className="mb-2 text-2xl font-semibold">Search</h1>
        <p className="text-muted">Type a movie or series name in the search box above.</p>
      </>
    );
  }

  const { results, totalPages, totalResults } = await searchMedia(query, page);

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Results for “{query}”</h1>
      <p className="mb-6 text-sm text-muted" aria-live="polite">
        {totalResults === 0 ? "No titles found." : `${totalResults.toLocaleString("en-US")} titles found`}
      </p>
      {results.length > 0 && <MediaGrid items={results} priority />}
      <Pagination pathname="/search" query={{ q: query }} page={page} totalPages={totalPages} />
    </>
  );
}
