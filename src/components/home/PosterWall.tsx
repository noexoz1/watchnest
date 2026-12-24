import Image from "next/image";
import { getLocale } from "@/lib/i18n/server";
import { getPopular, getTrending } from "@/lib/tmdb/tmdb";
import { tmdbImage } from "@/lib/tmdb/urls";

const ROWS = 5;
const PER_ROW = 10;

// The background of the welcome screen: slowly drifting rows of this week's
// posters. Purely decorative. The images are lazy, and the whole screen is
// display:none for everyone who doesn't see it, so they download nothing.
export async function PosterWall() {
  const locale = await getLocale();
  const lists = await Promise.all([getTrending(locale), getPopular("movie", locale), getPopular("tv", locale)]);
  const posters = [...new Set(lists.flat().flatMap((item) => item.posterPath ?? []))];
  if (posters.length < PER_ROW) return null; // too few to fill a row: plain dark background

  return (
    <div className="poster-wall">
      {Array.from({ length: ROWS }, (_, row) => {
        const start = row * PER_ROW;
        const paths = Array.from({ length: PER_ROW }, (_, i) => posters[(start + i) % posters.length]);
        return (
          // Each row holds its posters twice, so it can loop without a visible jump.
          <div key={row} className="poster-row" style={{ "--row": row } as React.CSSProperties}>
            {[...paths, ...paths].map((path, i) => (
              <Image
                key={i}
                src={tmdbImage(path, "w342")!}
                alt=""
                width={192}
                height={288}
                draggable={false}
                className="poster-tile"
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
