import Link from "next/link";
import { Suspense } from "react";
import { MediaGridSkeleton, MediaRow } from "@/components/media/MediaRow";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getPopular, getTrending } from "@/lib/tmdb/tmdb";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:py-14">
      {/* Tells search engines the site has a search page (enables a search box in results). */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: SITE_URL,
          potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <section>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
          Every movie and series you want to watch,{" "}
          <span className="text-amber-400">in one place.</span>
        </h1>
        <p className="mt-4 max-w-xl text-zinc-400 sm:text-lg">
          Search millions of titles, build your watchlist, and rate what you&apos;ve seen.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="rounded-md bg-amber-400 px-5 py-3 font-medium text-zinc-950 hover:bg-amber-300"
          >
            Get started
          </Link>
          <Link href="/login" className="rounded-md border border-zinc-700 px-5 py-3 hover:bg-zinc-800">
            I already have an account
          </Link>
        </div>
      </section>

      <Suspense fallback={<MediaGridSkeleton count={6} />}>
        <TrendingRow />
      </Suspense>
      <Suspense fallback={<MediaGridSkeleton count={6} />}>
        <PopularRow mediaType="movie" />
      </Suspense>
      <Suspense fallback={<MediaGridSkeleton count={6} />}>
        <PopularRow mediaType="tv" />
      </Suspense>
    </div>
  );
}

async function TrendingRow() {
  return <MediaRow title="Trending this week" items={await getTrending()} />;
}

async function PopularRow({ mediaType }: { mediaType: "movie" | "tv" }) {
  const items = await getPopular(mediaType);
  return <MediaRow title={mediaType === "movie" ? "Popular movies" : "Popular series"} items={items} />;
}
