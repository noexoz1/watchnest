import Image from "next/image";
import { tmdbImage } from "@/lib/tmdb/urls";

// The wide picture above a title's poster. As wide as the page's content, not
// the whole window, so it stays sharp and bright. A blurred copy of the same
// picture lies behind it and reaches a little further out: the sharp one fades
// into it at the sides, so there is no hard edge (masks in globals.css).

/**
 * On lower windows the banner gets lower too, so the poster and the totals
 * under it fit on the screen without scrolling: the rems are what the header,
 * the rest of the poster and the totals need.
 */
export const BANNER_SIZE =
  "aspect-video max-h-[60svh] w-full max-w-6xl sm:aspect-[21/9] sm:max-h-[max(14rem,100svh-25rem)] lg:max-h-[max(14rem,100svh-22rem)]";

export function TitleBanner({ path }: { path: string }) {
  return (
    <div className={`relative mx-auto ${BANNER_SIZE}`}>
      {/* A mask also cuts off everything outside its box, so this box is as wide as the glow. */}
      <div className="banner absolute inset-0 sm:-inset-x-28">
        <div className="banner-glow absolute inset-0 hidden overflow-hidden sm:block">
          <Image src={tmdbImage(path, "w780")!} alt="" fill sizes="256px" className="scale-105 object-cover object-[50%_25%] blur-xl" />
        </div>
        <div className="banner-sharp absolute inset-0 sm:inset-x-28">
          {/* Preloaded like the poster: it is the largest thing on screen, so it
              counts as the page's main paint (LCP). "original" is only the source;
              the image optimizer sends each screen the size it needs. */}
          <Image
            src={tmdbImage(path, "original")!}
            alt=""
            fill
            preload
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="object-cover object-[50%_25%]"
          />
        </div>
      </div>
    </div>
  );
}
