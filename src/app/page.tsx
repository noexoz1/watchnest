import Link from "next/link";
import { Suspense } from "react";
import { FeaturedHero } from "@/components/home/FeaturedHero";
import { IntroSplash } from "@/components/home/IntroSplash";
import { MediaGridSkeleton, MediaRow, mediaKey } from "@/components/media/MediaRow";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getPopular, getTrending } from "@/lib/tmdb/tmdb";
import { PageTransition } from "@/components/motion/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <IntroSplash />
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
      {/* The hero shows a film, so the page's own title is kept for search engines
          and screen readers; visitors see the same message in the pitch below. */}
      <h1 className="sr-only">WatchNest: track the movies and series you watch</h1>

      <Suspense fallback={<div className="min-h-[68svh] sm:min-h-[78svh]" aria-hidden />}>
        <FeaturedHero />
      </Suspense>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pb-14 pt-6">
        <Suspense fallback={<MediaGridSkeleton count={6} />}>
          <TrendingRow />
        </Suspense>
        {/* Depends on the session, so it streams in; the rest of the page stays static. */}
        <Suspense fallback={null}>
          <VisitorPitch />
        </Suspense>
        <Suspense fallback={<MediaGridSkeleton count={6} />}>
          <PopularRow mediaType="movie" />
        </Suspense>
        <Suspense fallback={<MediaGridSkeleton count={6} />}>
          <PopularRow mediaType="tv" />
        </Suspense>
      </div>
    </PageTransition>
  );
}

// What the site does, for people who aren't signed in. Members don't need it.
async function VisitorPitch() {
  const user = await getCurrentUser();
  if (user) return null;
  return (
    <section
      data-reveal
      aria-labelledby="pitch-heading"
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
    >
      <div>
        <h2 id="pitch-heading" className="font-display text-4xl tracking-wide sm:text-5xl">
          Every movie and series, <span className="text-accent-text">in one place</span>
        </h2>
        <p className="mt-2 max-w-xl text-muted">
          Build your watchlist, rate what you&apos;ve seen, and read what other viewers think.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <Link href="/register" className="rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover">
          Get started
        </Link>
        <Link href="/login" className="rounded-md border border-line-strong px-5 py-3 hover:bg-surface-2">
          Log in
        </Link>
      </div>
    </section>
  );
}

async function TrendingRow() {
  return <MediaRow title="Trending this week" items={await getTrending()} />;
}

async function PopularRow({ mediaType }: { mediaType: "movie" | "tv" }) {
  // Both lists are cached, so reading trending again costs nothing. Titles that
  // are also trending already have a card above, which keeps the poster morph.
  const [items, trending] = await Promise.all([getPopular(mediaType), getTrending()]);
  return (
    <MediaRow
      title={mediaType === "movie" ? "Popular movies" : "Popular series"}
      items={items}
      noMorph={new Set(trending.slice(0, 18).map(mediaKey))}
    />
  );
}
