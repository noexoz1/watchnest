import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteList } from "@/app/actions/lists";
import { ListForm } from "@/components/lists/ListForm";
import { RemoveFromList } from "@/components/lists/RemoveFromList";
import { ShareControls } from "@/components/lists/ShareControls";
import { MediaCard } from "@/components/media/MediaCard";
import { MediaGridSkeleton } from "@/components/media/MediaRow";
import { PageTransition } from "@/components/motion/PageTransition";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { requireUser } from "@/lib/auth/session";
import { savedToSummary } from "@/lib/data/library";
import { getOwnList } from "@/lib/data/lists";
import { getLocale, getText } from "@/lib/i18n/server";
import { absoluteUrl } from "@/lib/site";
import { localizeSaved } from "@/lib/tmdb/tmdb";

// The owner's view of one list. Other people see /shared/<shareId> instead.

type Props = PageProps<"/[lang]/lists/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).listPages.one, robots: { index: false } };
}

export default async function ListPage({ params }: Props) {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <Link href="/lists" className="text-sm text-muted underline-offset-2 hover:text-foreground hover:underline">
          {t.listPages.back}
        </Link>
        <Suspense
          fallback={
            <>
              <div className="mb-8 mt-3 h-12 w-64 animate-pulse rounded bg-surface-2" />
              <MediaGridSkeleton count={6} />
            </>
          }
        >
          <OwnList params={params} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function OwnList({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const user = await requireUser(`/lists/${id}`);
  const list = await getOwnList(user.id, id);
  // Someone else's list gives the same 404 as one that doesn't exist.
  if (!list) notFound();
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  const titles = await localizeSaved(list.items.map(savedToSummary), locale);

  return (
    <div className="mt-3 flex flex-col gap-8">
      <header className="flex flex-col gap-5">
        <div>
          <h1 className="break-words font-display text-5xl leading-none tracking-wide">{list.name}</h1>
          {list.description && (
            <p className="mt-2 max-w-2xl whitespace-pre-line break-words text-subtle">{list.description}</p>
          )}
        </div>

        <section aria-label={t.listPages.sharing} className="rounded-lg border border-line bg-surface/60 p-4">
          {/* No language in the link: every visitor gets the page in their own. */}
          <ShareControls listId={list.id} url={list.shareId && absoluteUrl(`/shared/${list.shareId}`)} />
        </section>

        <div className="flex flex-col gap-4">
          <details className="max-w-xl">
            <summary className="w-fit cursor-pointer text-sm text-muted hover:text-foreground">
              {t.listPages.edit}
            </summary>
            <div className="mt-4">
              <ListForm list={{ id: list.id, name: list.name, description: list.description }} />
            </div>
          </details>
          <ConfirmButton
            action={deleteList}
            fields={{ listId: list.id }}
            label={t.listPages.delete}
            question={t.listPages.deleteQuestion}
            className="self-start text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
          />
        </div>
      </header>

      <section aria-labelledby="titles">
        <h2 id="titles" className="mb-4 text-xl font-semibold">
          {t.listPages.titles} <span className="text-base font-normal text-muted">({list.items.length})</span>
        </h2>
        {list.items.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {titles.map((item) => (
              <li key={`${item.mediaType}-${item.id}`}>
                <MediaCard item={item} />
                <RemoveFromList listId={list.id} mediaType={item.mediaType} tmdbId={item.id} title={item.title} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">
            {t.listPages.empty}{" "}
            <Link href="/discover" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
              {t.listPages.discover}
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
