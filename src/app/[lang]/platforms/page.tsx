import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { pageAlternates } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { RegionPicker } from "@/components/region/RegionPicker";
import { getVisitorRegion } from "@/lib/region";
import { getPlatforms } from "@/lib/tmdb/platforms";
import { tmdbImage } from "@/lib/tmdb/urls";
import { PageTransition } from "@/components/motion/PageTransition";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return {
    title: t.platforms.metaTitle,
    description: t.platforms.metaDescription,
    alternates: pageAlternates("/platforms", locale),
  };
}

export default async function PlatformsPage() {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">{t.header.platforms}</h1>
        <div className="mt-2 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-muted">{t.platforms.text}</p>
          <Suspense>
            <RegionPicker />
          </Suspense>
        </div>
        <Suspense fallback={<div className="mt-8 h-64" aria-hidden />}>
          <PlatformGrid />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function PlatformGrid() {
  const platforms = await getPlatforms((await getVisitorRegion()).region);
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {platforms.map((p) => {
        const logo = tmdbImage(p.logoPath, "w185");
        return (
          <li key={p.slug} data-reveal>
            <Link
              href={`/platforms/${p.slug}`}
              className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface p-5 hover:border-line-strong hover:bg-surface-2"
            >
              {logo && <Image src={logo} alt="" width={64} height={64} className="rounded-2xl" />}
              <span className="font-medium">{p.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
