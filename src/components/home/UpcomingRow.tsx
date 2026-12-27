import Image from "next/image";
import { WatchlistButton } from "@/components/library/WatchlistButton";
import { IntentLink } from "@/components/media/IntentLink";
import { RowScroller } from "@/components/media/RowScroller";
import { formatDate } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { getUpcoming } from "@/lib/tmdb/tmdb";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";
import { DAY_MS } from "@/lib/site-day";
import { today } from "@/lib/today";

// Awaited films with the days left until they come out. Wide cards, so the page
// isn't one poster row after another.
export async function UpcomingRow() {
  const [locale, t, day] = await Promise.all([getLocale(), getText(), today()]);
  const films = await getUpcoming(day, locale);
  if (films.length === 0) return null;

  return (
    <section data-reveal aria-labelledby="upcoming-heading">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 id="upcoming-heading" className="font-display text-3xl tracking-wide sm:text-4xl">
          {t.home.upcoming}
        </h2>
        <p className="text-sm text-muted">{t.home.upcomingNote}</p>
      </div>
      <RowScroller label={t.home.upcoming}>
        {films.map((film) => (
          <li key={film.id} className="w-72 shrink-0 snap-start sm:w-80">
            <IntentLink href={mediaPath("movie", film.id, film.slug)} className="group block rounded-xl">
              <div className="relative aspect-video overflow-hidden rounded-xl bg-surface-2">
                <Image
                  src={tmdbImage(film.backdropPath ?? film.posterPath, "w780")!}
                  alt=""
                  fill
                  sizes="320px"
                  className="object-cover transition duration-500 motion-safe:group-hover:scale-105"
                />
                <p className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-accent-text">
                  {t.home.daysLeft(film.releaseDay - day)}
                </p>
              </div>
              <h3 lang={film.titleLang} className="mt-3 truncate font-medium group-hover:text-accent-text">
                {film.title}
              </h3>
              <p className="text-sm text-muted">{formatDate(new Date(film.releaseDay * DAY_MS), locale)}</p>
            </IntentLink>
            <WatchlistButton
              mediaType="movie"
              tmdbId={film.id}
              title={film.title}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 text-sm hover:bg-surface-2"
            />
          </li>
        ))}
      </RowScroller>
    </section>
  );
}
