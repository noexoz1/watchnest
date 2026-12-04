import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChipScroller } from "@/components/discover/ChipScroller";
import { FilterTabs, parsePage, parseSort, SORT_LABELS } from "@/components/discover/FilterTabs";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { Pagination } from "@/components/media/Pagination";
import { findPlatform, getPlatforms, REGION_NAMES } from "@/lib/tmdb/platforms";
import { discoverMedia } from "@/lib/tmdb/tmdb";
import type { DiscoverSort, MediaType } from "@/lib/tmdb/types";
import { tmdbImage } from "@/lib/tmdb/urls";
import { ListTransition } from "@/components/motion/ListTransition";
import { PageTransition } from "@/components/motion/PageTransition";

// "What's on Netflix?": the titles included in one streaming subscription in
// Turkey (Apple TV: the US, see platforms.ts). Movies or series, by popularity,
// release date or rating. Like the
// genre pages, the platform is in the path and the filters are query
// parameters. TMDB doesn't say when a title was added to a service, so
// "Newest" means the most recently released titles available there.

type Props = PageProps<"/platforms/[slug]">;

const TYPE_LABELS: Record<MediaType, string> = { movie: "Movies", tv: "Series" };

export async function generateStaticParams() {
  return (await getPlatforms()).map((p) => ({ slug: p.slug }));
}

async function loadPlatform(params: Props["params"]) {
  const platform = await findPlatform((await params).slug);
  if (!platform) notFound();
  return platform;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const platform = await loadPlatform(params);
  return {
    title: `What's on ${platform.name}`,
    description: `Popular and new movies and series on ${platform.name}. Add them to your watchlist on WatchNest.`,
    alternates: { canonical: `/platforms/${platform.slug}` },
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
  const [platform, platforms] = await Promise.all([loadPlatform(params), getPlatforms()]);
  const logo = tmdbImage(platform.logoPath, "w185");

  return (
    <>
      <div className="flex items-center gap-4">
        {logo && (
          <Image src={logo} alt="" width={72} height={72} preload className="rounded-2xl shadow-lg shadow-black/30" />
        )}
        <div>
          <h1 className="font-display text-5xl leading-none tracking-wide sm:text-6xl">{platform.name}</h1>
          <p className="mt-1 text-muted">
            What&apos;s on {platform.name} in {REGION_NAMES[platform.region]} right now
          </p>
        </div>
      </div>

      <ChipScroller className="mt-5" label="Platforms" current={platform.slug}>
        <ul className="flex gap-2">
          {platforms.map((p) => {
            const current = p.id === platform.id;
            const pLogo = tmdbImage(p.logoPath, "w92");
            return (
              <li key={p.id} className="shrink-0">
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
    </>
  );
}

async function PlatformResults({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [platform, query] = await Promise.all([loadPlatform(params), searchParams]);
  const mediaType: MediaType = query.type === "tv" ? "tv" : "movie";
  const sort = parseSort(query.sort);
  const page = parsePage(query.page);
  const { results, totalPages, totalResults } = await discoverMedia(
    mediaType,
    { platform: platform.id, region: platform.region },
    sort,
    page,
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
          label="Movies or series"
          options={(["movie", "tv"] as const).map((type) => ({
            key: type,
            label: TYPE_LABELS[type],
            href: { pathname, query: filters(type, sort) },
            current: type === mediaType,
          }))}
        />
        <FilterTabs
          label="Sort by"
          options={(Object.keys(SORT_LABELS) as DiscoverSort[]).map((key) => ({
            key,
            label: SORT_LABELS[key],
            href: { pathname, query: filters(mediaType, key) },
            current: key === sort,
          }))}
        />
        <p className="text-sm text-muted sm:ml-auto">
          {totalResults.toLocaleString("en-US")} {mediaType === "movie" ? "movies" : "series"}
        </p>
      </div>
      {platform.region !== "TR" && (
        <p className="-mt-3 mb-6 text-sm text-muted">
          TMDB has no complete {platform.name} catalogue for Turkey, so this list shows the US one. {platform.name}
          &apos;s own shows are the same everywhere; some licensed films may differ.
        </p>
      )}
      {sort === "new" && (
        <p className="-mt-3 mb-6 text-sm text-muted">
          Most recently released titles you can watch on {platform.name} with a subscription.
        </p>
      )}

      <ListTransition listKey={`${platform.slug}-${mediaType}-${sort}-${page}`}>
        {results.length > 0 ? (
          <MediaGrid items={results} priority />
        ) : (
          <p className="text-muted">Nothing found on this page.</p>
        )}
      </ListTransition>
      <Pagination pathname={pathname} query={filters(mediaType, sort)} page={page} totalPages={totalPages} />

      {/* TMDB's availability data comes from JustWatch, which must be credited. */}
      <p className="mt-8 text-xs text-muted">
        Availability data from{" "}
        <a
          href="https://www.justwatch.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-foreground"
        >
          JustWatch
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        .
      </p>
    </>
  );
}
