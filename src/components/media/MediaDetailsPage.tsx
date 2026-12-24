import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { TitleReviews } from "@/components/library/TitleReviews";
import { UserActivityPanel } from "@/components/library/UserActivityPanel";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatDate, formatRating, localePath, pageAlternates, type Locale } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import type { Text } from "@/lib/i18n/text";
import { absoluteUrl } from "@/lib/site";
import { getDetails } from "@/lib/tmdb/tmdb";
import type { MediaDetails, MediaType } from "@/lib/tmdb/types";
import { mediaPath, parseMediaId, tmdbImage } from "@/lib/tmdb/urls";
import { MediaRow } from "./MediaRow";
import { TitleStats } from "./TitleStats";
import { TrailerButton } from "./TrailerButton";
import { WhereToWatch } from "./WhereToWatch";
import { PageTransition } from "@/components/motion/PageTransition";

// Shared by /movie/[slug] and /tv/[slug].

type Params = Promise<{ slug: string }>;

async function loadDetails(mediaType: MediaType, params: Params) {
  const id = parseMediaId((await params).slug);
  if (!id) notFound();
  return getDetails(mediaType, id, await getLocale());
}

export async function detailsMetadata(mediaType: MediaType, params: Params): Promise<Metadata> {
  const item = await loadDetails(mediaType, params);
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const title = item.year ? `${item.title} (${item.year})` : item.title;
  const description =
    item.overview.length > 160 ? `${item.overview.slice(0, 157).trimEnd()}…` : item.overview;
  const poster = tmdbImage(item.posterPath, "w500");

  return {
    title,
    description: description || undefined,
    // Many slugs can reach the same id (/movie/550, /movie/550-anything);
    // the canonical link tells search engines which URL is the real one.
    alternates: pageAlternates(mediaPath(mediaType, item.id, item.slug), locale),
    openGraph: {
      title,
      description: description || undefined,
      type: mediaType === "movie" ? "video.movie" : "video.tv_show",
      images: poster ? [{ url: poster, width: 500, height: 750, alt: t.posterOf(item.title) }] : [],
    },
  };
}

export function MediaDetailsPage({ mediaType, params }: { mediaType: MediaType; params: Params }) {
  return (
    <PageTransition>
      {/* Suspense reveal: if the title isn't ready yet, the skeleton fades out
          and the page fades in over it instead of popping in (globals.css). */}
      <Suspense
        fallback={
          <ViewTransition exit="skeleton-exit" default="none">
            <DetailsSkeleton />
          </ViewTransition>
        }
      >
        <DetailsContent mediaType={mediaType} params={params} />
      </Suspense>
    </PageTransition>
  );
}

async function DetailsContent({ mediaType, params }: { mediaType: MediaType; params: Params }) {
  const item = await loadDetails(mediaType, params);
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  // Keyed by title: going from one title straight to another ("More like
  // this") keeps the page mounted, so the key makes the old one fade out and
  // the new one fade in.
  return (
    <ViewTransition key={`${item.mediaType}-${item.id}`} enter="details-enter" exit="page-exit" default="none">
      <DetailsView item={item} locale={locale} t={t} />
    </ViewTransition>
  );
}

function DetailsView({ item, locale, t }: { item: MediaDetails; locale: Locale; t: Text }) {
  const backdrop = tmdbImage(item.backdropPath, "w1280");
  const poster = tmdbImage(item.posterPath, "w500");
  const facts = [
    t[item.mediaType],
    item.year,
    item.runtime ? t.details.runtime(Math.floor(item.runtime / 60), item.runtime % 60) : null,
    item.seasons ? t.details.seasons(item.seasons) : null,
  ].filter(Boolean);

  return (
    <article>
      <JsonLd data={structuredData(item, locale)} />
      <div className="relative">
        {backdrop && (
          <div className="absolute inset-0 -z-10 h-80 overflow-hidden sm:h-[28rem]">
            {/* Preloaded as well as the poster: on phones this wide, faded image is the
                largest thing on screen, so it counts as the page's main paint (LCP). */}
            <Image src={backdrop} alt="" fill preload sizes="100vw" className="object-cover opacity-30" />
            <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
          </div>
        )}

        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-10 pt-10 sm:flex-row sm:pt-16">
          {/* sm:self-start: in the side-by-side layout a flex item stretches to the
              row's height by default. Signed-in users get a taller column (rating +
              review form), which stretched the poster into a tall, blurry crop. */}
          <div className="mx-auto flex w-48 shrink-0 flex-col gap-4 sm:mx-0 sm:w-64 sm:self-start">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-2 shadow-2xl">
              {poster ? (
                <Image
                  src={poster}
                  alt={t.posterOf(item.title)}
                  fill
                  preload
                  sizes="(min-width: 640px) 256px, 192px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted">{t.noPoster}</div>
              )}
            </div>
            <Suspense fallback={<div className="h-12" aria-hidden />}>
              <TitleStats mediaType={item.mediaType} tmdbId={item.id} />
            </Suspense>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h1 lang={item.titleLang} className="font-display text-5xl leading-none tracking-wide sm:text-6xl">
                {item.title}
              </h1>
              <p className="mt-2 text-sm text-subtle">{facts.join(" · ")}</p>
            </div>

            {item.genres.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label={t.details.genres}>
                {/* Each genre links to its discover page. */}
                {item.genres.map((genre) => (
                  <li key={genre.slug}>
                    <Link
                      href={`/discover/${item.mediaType}/${genre.slug}`}
                      className="block rounded-full border border-line-strong px-3 py-1 text-xs hover:border-accent hover:bg-surface-2"
                    >
                      {genre.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {item.voteAverage > 0 && (
              <p className="text-lg">
                <span className="font-semibold text-accent-text">★ {formatRating(item.voteAverage, locale)}</span>
                <span className="text-sm text-muted"> {t.details.onTmdb}</span>
              </p>
            )}

            {item.tagline && <p className="italic text-subtle">“{item.tagline}”</p>}

            {item.trailer && (
              <div>
                <TrailerButton trailer={item.trailer} title={item.title} />
              </div>
            )}

            <section aria-labelledby="overview-heading">
              <h2 id="overview-heading" className="mb-1 font-semibold">
                {t.details.overview}
              </h2>
              <p lang={item.overview ? item.overviewLang : undefined} className="max-w-3xl leading-relaxed text-subtle">
                {item.overview || t.details.noOverview}
              </p>
            </section>

            <dl className="grid max-w-xl grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm">
              {item.creators.length > 0 && (
                <>
                  <dt className="text-muted">{t.details.creator[item.mediaType]}</dt>
                  <dd>{item.creators.join(", ")}</dd>
                </>
              )}
              {item.releaseDate && (
                <>
                  <dt className="text-muted">{t.details.released[item.mediaType]}</dt>
                  <dd>
                    <time dateTime={item.releaseDate}>{formatDate(new Date(`${item.releaseDate}T00:00:00Z`), locale)}</time>
                  </dd>
                </>
              )}
              <dt className="text-muted">{t.details.status}</dt>
              <dd>{t.details.statuses[item.status] ?? item.status}</dd>
            </dl>

            <WhereToWatch mediaType={item.mediaType} tmdbId={item.id} releaseDate={item.releaseDate} />

            <section
              aria-labelledby="your-activity-heading"
              className="mt-2 max-w-xl rounded-lg border border-line bg-surface/60 p-4"
            >
              <h2 id="your-activity-heading" className="mb-3 font-semibold">
                {t.details.activity}
              </h2>
              {/* Per-user content streams in; the rest of the page stays cached. */}
              <Suspense fallback={<div className="h-10 animate-pulse rounded bg-surface-2" aria-hidden />}>
                <UserActivityPanel
                  title={{
                    mediaType: item.mediaType,
                    tmdbId: item.id,
                    title: item.title,
                    titleLang: item.titleLang,
                    year: item.year,
                    poster: tmdbImage(item.posterPath, "w185"),
                  }}
                />
              </Suspense>
            </section>
          </div>
        </div>
      </div>

      {item.cast.length > 0 && (
        <section data-reveal aria-labelledby="cast-heading" className="mx-auto max-w-6xl px-4">
          <h2 id="cast-heading" className="mb-4 font-display text-3xl tracking-wide sm:text-4xl">
            {t.details.cast}
          </h2>
          {/* Scrolls sideways on phones and has no links inside, so it takes keyboard
              focus itself; arrow keys then scroll it. */}
          <ul
            tabIndex={0}
            aria-labelledby="cast-heading"
            className="-mx-4 flex gap-4 overflow-x-auto rounded-md px-4 pb-2 outline-none focus-visible:ring-2 focus-visible:ring-focus sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6"
          >
            {item.cast.map((person) => {
              const photo = tmdbImage(person.profilePath, "w185");
              return (
                <li key={person.id} className="w-28 shrink-0 sm:w-auto">
                  <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-2">
                    {photo && (
                      <Image
                        src={photo}
                        alt={person.name}
                        fill
                        sizes="(min-width: 1024px) 160px, (min-width: 640px) 25vw, 112px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <p className="mt-2 text-sm font-medium">{person.name}</p>
                  {person.character && <p className="text-xs text-muted">{person.character}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {item.recommendations.length > 0 && (
        <div className="mx-auto mt-12 max-w-6xl px-4">
          <MediaRow title={t.details.more} items={item.recommendations} />
        </div>
      )}

      <section data-reveal aria-labelledby="reviews-heading" className="mx-auto mt-12 max-w-6xl px-4">
        <h2 id="reviews-heading" className="mb-4 font-display text-3xl tracking-wide sm:text-4xl">
          {t.details.reviews}
        </h2>
        <div className="max-w-3xl">
          <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-surface-2" aria-hidden />}>
            <TitleReviews mediaType={item.mediaType} tmdbId={item.id} />
          </Suspense>
        </div>
      </section>
    </article>
  );
}

// schema.org Movie / TVSeries. TMDB's score is left out on purpose: Google
// only allows aggregateRating for ratings collected on the site itself.
function structuredData(item: MediaDetails, locale: Locale) {
  const isMovie = item.mediaType === "movie";
  const people = (names: string[]) => names.map((name) => ({ "@type": "Person", name }));
  return {
    "@context": "https://schema.org",
    "@type": isMovie ? "Movie" : "TVSeries",
    name: item.title,
    url: absoluteUrl(localePath(mediaPath(item.mediaType, item.id, item.slug), locale)),
    description: item.overview || undefined,
    image: tmdbImage(item.posterPath, "w500") ?? undefined,
    genre: item.genres.map((g) => g.name),
    [isMovie ? "datePublished" : "startDate"]: item.releaseDate ?? undefined,
    [isMovie ? "director" : "creator"]: people(item.creators),
    actor: people(item.cast.slice(0, 5).map((c) => c.name)),
    ...(isMovie && item.runtime ? { duration: `PT${item.runtime}M` } : {}),
    ...(!isMovie && item.seasons ? { numberOfSeasons: item.seasons } : {}),
  };
}

function DetailsSkeleton() {
  return (
    // min-h-svh keeps the footer below the fold until the real content arrives,
    // so the page doesn't jump (layout shift / CLS).
    // skeleton-delay: invisible for the first moment, so a quick load shows no grey boxes at all.
    <div
      aria-hidden
      className="skeleton-delay mx-auto flex min-h-svh max-w-6xl flex-col gap-8 px-4 pt-10 sm:flex-row sm:pt-16"
    >
      <div className="mx-auto aspect-[2/3] w-48 animate-pulse rounded-lg bg-surface-2 sm:mx-0 sm:w-64" />
      <div className="flex flex-1 flex-col gap-4">
        <div className="h-9 w-2/3 animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
        <div className="h-24 w-full max-w-3xl animate-pulse rounded bg-surface-2" />
      </div>
    </div>
  );
}
