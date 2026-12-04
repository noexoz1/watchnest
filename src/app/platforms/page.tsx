import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getPlatforms } from "@/lib/tmdb/platforms";
import { tmdbImage } from "@/lib/tmdb/urls";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Streaming platforms",
  description: "See what's on Netflix, Prime Video, Disney+, HBO Max and other streaming services in Turkey.",
  alternates: { canonical: "/platforms" },
};

export default function PlatformsPage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <h1 className="font-display text-5xl tracking-wide sm:text-6xl">Platforms</h1>
        <p className="mt-2 text-muted">Pick a streaming service to see what&apos;s popular and new on it in Turkey.</p>
        <Suspense fallback={<div className="mt-8 h-64" aria-hidden />}>
          <PlatformGrid />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function PlatformGrid() {
  const platforms = await getPlatforms();
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {platforms.map((p) => {
        const logo = tmdbImage(p.logoPath, "w185");
        return (
          <li key={p.id} data-reveal>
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
