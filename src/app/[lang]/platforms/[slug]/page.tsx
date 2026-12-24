import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChipScroller } from "@/components/discover/ChipScroller";
import { FilterTabs, parsePage, parseSort, SORTS } from "@/components/discover/FilterTabs";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { Pagination } from "@/components/media/Pagination";
import { formatNumber, pageAlternates } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { RegionPicker } from "@/components/region/RegionPicker";
import { getVisitorRegion, regionName } from "@/lib/region";
import { findPlatform, getPlatforms, PLATFORM_SLUGS } from "@/lib/tmdb/platforms";
import { discoverMedia } from "@/lib/tmdb/tmdb";
import type { DiscoverSort, MediaType } from "@/lib/tmdb/types";
import { tmdbImage } from "@/lib/tmdb/urls";
import { ListTransition } from "@/components/motion/ListTransition";
import { PageTransition } from "@/components/motion/PageTransition";

// "What's on Netflix?": the titles included in one streaming subscription in
// the visitor's country. Movies or series, by popularity, release date or
// rating. Like the genre pages, the platform is in the path and the filters are query
// parameters. TMDB doesn't say when a title was added to a service, so
// "Newest" means the most recently released titles available there.

type Props = PageProps<"/[lang]/platforms/[slug]">;

export function generateStaticParams() {
  return PLATFORM_SLUGS.map((slug) => ({ slug }));
}

async function loadPlatform(params: Props["params"]) {
  const platform = await findPlatform((await params).slug);
  if (!platform) notFound();
  return platform;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const platform = await loadPlatform(params);
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return {
    title: t.platforms.pageTitle(platform.name),
    description: t.platforms.pageDescription(platform.name),
    alternates: pageAlternates(`/platforms/${platform.slug}`, locale),
  };
}

export default function PlatformPage({ params, searchParams }: Props) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <Suspense fallback={<div className="h-44" aria-hidden />}>
          <PlatformHeader params={params} />
        </Suspense>
        <Suspense fallback={<MediaGridSkeleton />}>
          <PlatformResults params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function PlatformHeader({ params }: Pick<Props, "params">) {
  const [platform, t] = await Promise.all([loadPlatform(params), getText()]);
  const logo = tmdbImage(platform.logoPath, "w185");

  return (
    <>
      <div className="flex items-center gap-4">
        {logo && (
          <Image src={logo} alt="" width={72} height={72} preload className="rounded-2xl shadow-lg shadow-black/30" />
        )}
        <div>
          {/* lang: a brand name, so Turkish capital letters don't apply (NETFLIX, not NETFLİX). */}
          <h1 lang="en" className="font-display text-5xl leading-none tracking-wide sm:text-6xl">
            {platform.name}
          </h1>
          <div className="mt-1.5 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="text-muted">{t.platforms.subtitle(platform.name)}</p>
            <Suspense>
              <RegionPicker />
            </Suspense>
          </div>
        </div>
      </div>

      <Suspense fallback={<div className="mt-5 h-9" aria-hidden />}>
        <PlatformChips current={platform.slug} />
      </Suspense>
    </>
  );
}

/** The other services in the visitor's country. */
async function PlatformChips({ current: slug }: { current: string }) {
  const [{ region }, t] = await Promise.all([getVisitorRegion(), getText()]);
  const platforms = await getPlatforms(region);
  return (
    <ChipScroller className="mt-5" label={t.header.platforms} current={slug}>
      <ul className="flex gap-2">
        {platforms.map((p) => {
          const current = p.slug === slug;
          const pLogo = tmdbImage(p.logoPath, "w92");
          return (
            <li key={p.slug} className="shrink-0">
              <Link
                href={`/platforms/${p.slug}`}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm ${
                  current
                    ? "border-accent bg-accent font-medium text-on-accent"
                    : "border-line-strong hover:bg-surface-2"
                }`}
              >
                {pLogo && <Image src={pLogo} alt="" width={24} height={24} className="rounded-full" />}
                {p.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </ChipScroller>
  );
}

async function PlatformResults({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ slug, name }, query] = await Promise.all([loadPlatform(params), searchParams]);
  const [{ region }, locale, t] = await Promise.all([getVisitorRegion(), getLocale(), getText()]);
  const platform = (await getPlatforms(region)).find((p) => p.slug === slug);
  if (!platform) {
    return <p className="mt-8 text-muted">{t.platforms.notHere(name, regionName(region, locale))}</p>;
  }

  const mediaType: MediaType = query.type === "tv" ? "tv" : "movie";
  const sort = parseSort(query.sort);
  const page = parsePage(query.page);
  const { results, totalPages, totalResults } = await discoverMedia(
    mediaType,
    { platform: { ids: platform.ids, region: platform.catalogue } },
    sort,
    page,
    locale,
  );

  const pathname = `/platforms/${platform.slug}`;
  // Only non-default values go in the URL, so the plain URL stays canonical.
  const filters = (type: MediaType, by: DiscoverSort) => ({
    ...(type === "tv" ? { type } : {}),
    ...(by === "popular" ? {} : { sort: by }),
  });

  return (
    <>
      <div className="mb-6 mt-4 flex flex-wrap items-center gap-3">
        <FilterTabs
          label={t.platforms.typeLabel}
          options={(["movie", "tv"] as const).map((type) => ({
            key: type,
            label: t.types[type],
            href: { pathname, query: filters(type, sort) },
            current: type === mediaType,
          }))}
        />
        <FilterTabs
          label={t.sortBy}
          options={SORTS.map((key) => ({
            key,
            label: t.sort[key],
            href: { pathname, query: filters(mediaType, key) },
            current: key === sort,
          }))}
        />
        <p className="text-sm text-muted sm:ml-auto">
          {t.platforms.count(formatNumber(totalResults, locale), mediaType)}
        </p>
      </div>
      {platform.catalogue !== region && (
        <p className="-mt-3 mb-6 text-sm text-muted">
          {t.platforms.usNote(platform.name)}
        </p>
      )}
      {sort === "new" && (
        <p className="-mt-3 mb-6 text-sm text-muted">
          {t.platforms.newNote(platform.name)}
        </p>
      )}

      <ListTransition listKey={`${region}-${platform.slug}-${mediaType}-${sort}-${page}`}>
        {results.length > 0 ? (
          <MediaGrid items={results} priority />
        ) : (
          <p className="text-muted">{t.platforms.empty}</p>
        )}
      </ListTransition>
      <Pagination pathname={pathname} query={filters(mediaType, sort)} page={page} totalPages={totalPages} />

      {/* TMDB's availability data comes from JustWatch, which must be credited. */}
      <p className="mt-8 text-xs text-muted">
        {t.platforms.source}{" "}
        <a
          href="https://www.justwatch.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-foreground"
        >
          JustWatch
          <span className="sr-only"> {t.opensNewTab}</span>
        </a>
        .
      </p>
    </>
  );
}
