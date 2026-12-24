import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/MediaRow";
import { PageTransition } from "@/components/motion/PageTransition";
import { Avatar } from "@/components/profile/Avatar";
import { savedToSummary } from "@/lib/data/library";
import { getSharedList } from "@/lib/data/lists";
import { shownName } from "@/lib/profile";

// A list its owner chose to share. Works without an account; the long random
// id in the address is the only key.

type Props = PageProps<"/shared/[shareId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const list = await getSharedList((await params).shareId);
  // "Anyone with the link" doesn't mean "anyone who searches": never indexed.
  const robots = { index: false, follow: false };
  if (!list) return { title: "List not found", robots };
  const title = `${list.name} by ${shownName(list.user)}`;
  const description = list.description ?? `A list of ${list.items.length} movies and series on WatchNest.`;
  // The preview card that chat apps show for the link.
  return { title, description, robots, openGraph: { title, description, type: "website" } };
}

export default function SharedListPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <Suspense
          fallback={
            <>
              <div className="mb-8 h-24 w-72 animate-pulse rounded bg-surface-2" />
              <MediaGridSkeleton count={6} />
            </>
          }
        >
          <SharedList params={params} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function SharedList({ params }: Pick<Props, "params">) {
  const list = await getSharedList((await params).shareId);
  if (!list) notFound();
  const owner = shownName(list.user);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="break-words font-display text-5xl leading-none tracking-wide sm:text-6xl">{list.name}</h1>
        <p className="mt-3 flex items-center gap-2 text-sm text-muted">
          <Avatar name={owner} color={list.user.avatarColor} size="sm" />
          <span className="min-w-0 break-words">
            A list by {owner} · {list.items.length} {list.items.length === 1 ? "title" : "titles"}
          </span>
        </p>
        {list.description && (
          <p className="mt-4 max-w-2xl whitespace-pre-line break-words text-subtle">{list.description}</p>
        )}
      </header>

      {list.items.length ? (
        <section aria-label="Titles in this list">
          <MediaGrid items={list.items.map(savedToSummary)} priority />
        </section>
      ) : (
        <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">This list is still empty.</p>
      )}

      <p className="text-sm text-muted">
        <Link href="/lists" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
          Make your own list
        </Link>{" "}
        on WatchNest.
      </p>
    </div>
  );
}
