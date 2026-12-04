import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { searchMedia } from "@/lib/tmdb/tmdb";

export const metadata: Metadata = {
  title: "Search",
  // Search result pages are thin, duplicate content for search engines.
  robots: { index: false, follow: true },
};

export default function SearchPage(props: PageProps<"/search">) {
  return (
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
        <p className="text-zinc-400">Type a movie or series name in the search box above.</p>
      </>
    );
  }

  const { results, totalPages, totalResults } = await searchMedia(query, page);

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Results for “{query}”</h1>
      <p className="mb-6 text-sm text-zinc-400" aria-live="polite">
        {totalResults === 0 ? "No titles found." : `${totalResults.toLocaleString("en-US")} titles found`}
      </p>
      {results.length > 0 && <MediaGrid items={results} priority />}
      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link
              href={{ pathname: "/search", query: { q: query, page: page - 1 } }}
              className="rounded-md border border-zinc-700 px-4 py-2 hover:bg-zinc-800"
            >
              ← Previous
            </Link>
          )}
          <span className="text-zinc-400">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={{ pathname: "/search", query: { q: query, page: page + 1 } }}
              className="rounded-md border border-zinc-700 px-4 py-2 hover:bg-zinc-800"
            >
              Next →
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
