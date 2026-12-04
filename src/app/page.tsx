import Link from "next/link";
import { Suspense } from "react";
import { MediaGridSkeleton, MediaRow } from "@/components/media/MediaRow";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCurrentUser } from "@/lib/auth/session";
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
          <span className="text-accent-text">in one place.</span>
        </h1>
        <p className="mt-4 max-w-xl text-muted sm:text-lg">
          Search millions of titles, build your watchlist, and rate what you&apos;ve seen.
        </p>
        <div className="mt-6 flex min-h-12 flex-wrap gap-3">
          {/* Depends on the session, so it streams in; the rest of the page stays static. */}
          <Suspense fallback={null}>
            <HeroActions />
          </Suspense>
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

const primaryButton = "rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover";
const secondaryButton = "rounded-md border border-line-strong px-5 py-3 hover:bg-surface-2";

// Signed-in users get shortcuts to their lists instead of sign-up buttons.
async function HeroActions() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <>
        <Link href="/profile" className={primaryButton}>
          My watchlist
        </Link>
        <Link href="/search" className={secondaryButton}>
          Find something to watch
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href="/register" className={primaryButton}>
        Get started
      </Link>
      <Link href="/login" className={secondaryButton}>
        I already have an account
      </Link>
    </>
  );
}

async function TrendingRow() {
  return <MediaRow title="Trending this week" items={await getTrending()} priority />;
}

async function PopularRow({ mediaType }: { mediaType: "movie" | "tv" }) {
  const items = await getPopular(mediaType);
  return <MediaRow title={mediaType === "movie" ? "Popular movies" : "Popular series"} items={items} />;
}
