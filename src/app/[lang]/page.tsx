import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { FeaturedHero } from "@/components/home/FeaturedHero";
import { IntroSplash } from "@/components/home/IntroSplash";
import { Memories } from "@/components/home/Memories";
import { PosterWall } from "@/components/home/PosterWall";
import { UpcomingRow } from "@/components/home/UpcomingRow";
import { MediaGridSkeleton, MediaRow } from "@/components/media/MediaRow";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCurrentUser } from "@/lib/auth/session";
import { localePath, pageAlternates } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { getPopular, getTrending } from "@/lib/tmdb/tmdb";
import { PageTransition } from "@/components/motion/PageTransition";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: pageAlternates("/", await getLocale()) };
}

export default async function Home() {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return (
    <PageTransition>
      <IntroSplash>
        <Suspense fallback={null}>
          <PosterWall />
        </Suspense>
      </IntroSplash>
      {/* Tells search engines the site has a search page (enables a search box in results). */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: absoluteUrl(localePath("/", locale)),
          inLanguage: locale,
          potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl(localePath("/search", locale))}?q={search_term_string}` },
            "query-input": "required name=search_term_string",
          },
        }}
      />
      {/* The hero shows a film, so the page's own title is kept for search engines
          and screen readers; visitors see the same message in the pitch below. */}
      <h1 className="sr-only">{t.home.heading}</h1>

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
        <Suspense fallback={<div aria-hidden className="h-[40rem]" />}>
          <Memories />
        </Suspense>
        <Suspense fallback={<MediaGridSkeleton count={6} />}>
          <PopularRow mediaType="tv" />
        </Suspense>
        <Suspense fallback={<div aria-hidden className="h-80" />}>
          <UpcomingRow />
        </Suspense>
      </div>
    </PageTransition>
  );
}

// What the site does, for people who aren't signed in. Members don't need it.
async function VisitorPitch() {
  const [user, t] = await Promise.all([getCurrentUser(), getText()]);
  if (user) return null;
  return (
    <section
      data-reveal
      aria-labelledby="pitch-heading"
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
    >
      <div>
        <h2 id="pitch-heading" className="font-display text-4xl tracking-wide sm:text-5xl">
          {t.home.pitch} <span className="text-accent-text">{t.home.pitchAccent}</span>
        </h2>
        <p className="mt-2 max-w-xl text-muted">
          {t.home.pitchText}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <Link href="/register" className="rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover">
          {t.home.getStarted}
        </Link>
        <Link href="/login" className="rounded-md border border-line-strong px-5 py-3 hover:bg-surface-2">
          {t.logIn}
        </Link>
      </div>
    </section>
  );
}

async function TrendingRow() {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return <MediaRow title={t.home.trending} items={await getTrending(locale)} />;
}

async function PopularRow({ mediaType }: { mediaType: "movie" | "tv" }) {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const items = await getPopular(mediaType, locale);
  return <MediaRow title={t.home.popular[mediaType]} items={items} />;
}
