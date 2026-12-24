import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { formatRating } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { getTrending } from "@/lib/tmdb/tmdb";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";
import { ParallaxBackdrop } from "./ParallaxBackdrop";

// Full-width hero with this week's #1 trending title. TMDB data is cached, so
// the hero is part of the prerendered page; only the session-dependent button
// streams in.
export async function FeaturedHero() {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const trending = await getTrending(locale);
  const item = trending.find((entry) => entry.backdropPath);
  if (!item) return null;

  const backdrop = tmdbImage(item.backdropPath, "w1280")!;
  const href = mediaPath(item.mediaType, item.id, item.slug);
  const facts = [
    t[item.mediaType],
    item.year,
    item.voteAverage > 0 ? `★ ${formatRating(item.voteAverage, locale)}` : null,
  ].filter(Boolean);

  return (
    <section
      aria-labelledby="featured-heading"
      className="relative isolate flex min-h-[68svh] items-end overflow-hidden sm:min-h-[78svh]"
    >
      <ParallaxBackdrop>
        {/* The likely LCP element on the home page, so it is preloaded. */}
        <Image src={backdrop} alt="" fill preload sizes="100vw" className="object-cover object-top" />
      </ParallaxBackdrop>
      {/* Fades the image into the page so text stays readable.
          Strong enough for 4.5:1 text contrast even over a black or white image. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/80 to-background/10" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/70 to-transparent" />

      <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:pb-16">
        <div className="max-w-2xl">
          {/* A solid badge: readable whatever part of the image ends up behind it. */}
          <p className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-on-accent motion-safe:animate-fade-up">
            {t.home.featured}
          </p>
          <h2
            id="featured-heading"
            lang={item.titleLang}
            className="mt-2 font-display text-6xl leading-[0.9] tracking-wide motion-safe:animate-fade-up motion-safe:[animation-delay:80ms] sm:text-8xl"
          >
            {item.title}
          </h2>
          <p className="mt-3 text-sm text-subtle motion-safe:animate-fade-up motion-safe:[animation-delay:160ms]">
            {facts.join(" · ")}
          </p>
          {item.overview && (
            <p className="mt-3 line-clamp-3 max-w-xl text-subtle motion-safe:animate-fade-up motion-safe:[animation-delay:220ms] sm:text-lg">
              {item.overview}
            </p>
          )}
          <div className="mt-6 flex min-h-12 flex-wrap gap-3 motion-safe:animate-fade-up motion-safe:[animation-delay:300ms]">
            <Link href={href} className="rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover">
              {t.home.viewDetails}
            </Link>
            <Suspense fallback={null}>
              <SessionAction />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}

// Signed-in users get a shortcut to their lists; visitors get a sign-up button.
async function SessionAction() {
  const [user, t] = await Promise.all([getCurrentUser(), getText()]);
  const className =
    "rounded-md border border-line-strong bg-background/40 px-5 py-3 backdrop-blur hover:bg-surface-2";
  return user ? (
    <Link href="/profile" className={className}>
      {t.home.myWatchlist}
    </Link>
  ) : (
    <Link href="/register" className={className}>
      {t.home.signUpFree}
    </Link>
  );
}
