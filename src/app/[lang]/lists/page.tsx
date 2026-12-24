import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { ListForm } from "@/components/lists/ListForm";
import { PageTransition } from "@/components/motion/PageTransition";
import { requireUser } from "@/lib/auth/session";
import { getUserLists } from "@/lib/data/lists";
import { getText } from "@/lib/i18n/server";
import { tmdbImage } from "@/lib/tmdb/urls";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).myLists, robots: { index: false } };
}

export default async function ListsPage() {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <h1 className="font-display text-5xl leading-none tracking-wide">{t.myLists}</h1>
        <p className="mt-2 text-muted">{t.listPages.text}</p>
        <Suspense fallback={<div className="mt-8 h-64 animate-pulse rounded-xl bg-surface" aria-hidden />}>
          <Lists />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function Lists() {
  const user = await requireUser("/lists");
  const [lists, t] = await Promise.all([getUserLists(user.id), getText()]);

  return (
    <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-start">
      <section aria-labelledby="your-lists" className="min-w-0 flex-1">
        <h2 id="your-lists" className="mb-4 text-xl font-semibold">
          {t.yourLists} <span className="text-base font-normal text-muted">({lists.length})</span>
        </h2>
        {lists.length ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {lists.map((list) => (
              <li key={list.id}>
                <Link
                  href={`/lists/${list.id}`}
                  className="block overflow-hidden rounded-lg border border-line bg-surface/60 outline-none hover:border-line-strong focus-visible:ring-2 focus-visible:ring-focus motion-safe:transition motion-safe:hover:-translate-y-0.5"
                >
                  {/* The first four posters as a cover. */}
                  <span aria-hidden className="grid grid-cols-4 gap-px bg-line">
                    {Array.from({ length: 4 }, (_, i) => {
                      const poster = tmdbImage(list.items[i]?.posterPath ?? null, "w185");
                      return (
                        <span key={i} className="relative aspect-[2/3] bg-surface-2">
                          {poster && <Image src={poster} alt="" fill sizes="120px" className="object-cover" />}
                        </span>
                      );
                    })}
                  </span>
                  <span className="block p-4">
                    <span className="block break-words font-medium">{list.name}</span>
                    <span className="mt-1 block text-sm text-muted">
                      {t.titles(String(list._count.items), list._count.items === 1)} ·{" "}
                      {list.shareId ? t.listPages.shared : t.listPages.private}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">
            {t.listPages.none}
          </p>
        )}
      </section>

      <section
        aria-labelledby="new-list"
        className="rounded-xl border border-line bg-surface/60 p-5 lg:sticky lg:top-6 lg:w-80 lg:shrink-0"
      >
        <h2 id="new-list" className="mb-4 text-xl font-semibold">
          {t.listPages.newList}
        </h2>
        <ListForm />
      </section>
    </div>
  );
}
