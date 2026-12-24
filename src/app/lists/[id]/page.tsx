import type { Metadata } from "next";
import Link from "next/link";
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
import { absoluteUrl } from "@/lib/site";

// The owner's view of one list. Other people see /shared/<shareId> instead.

type Props = PageProps<"/lists/[id]">;

export const metadata: Metadata = {
  title: "My list",
  robots: { index: false },
};

export default function ListPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <Link href="/lists" className="text-sm text-muted underline-offset-2 hover:text-foreground hover:underline">
          ← My lists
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

  return (
    <div className="mt-3 flex flex-col gap-8">
      <header className="flex flex-col gap-5">
        <div>
          <h1 className="break-words font-display text-5xl leading-none tracking-wide">{list.name}</h1>
          {list.description && (
            <p className="mt-2 max-w-2xl whitespace-pre-line break-words text-subtle">{list.description}</p>
          )}
        </div>

        <section aria-label="Sharing" className="rounded-lg border border-line bg-surface/60 p-4">
          <ShareControls listId={list.id} url={list.shareId && absoluteUrl(`/shared/${list.shareId}`)} />
        </section>

        <div className="flex flex-col gap-4">
          <details className="max-w-xl">
            <summary className="w-fit cursor-pointer text-sm text-muted hover:text-foreground">
              Edit name and description
            </summary>
            <div className="mt-4">
              <ListForm list={{ id: list.id, name: list.name, description: list.description }} />
            </div>
          </details>
          <ConfirmButton
            action={deleteList}
            fields={{ listId: list.id }}
            label="Delete this list"
            question="Delete this list? This can't be undone."
            className="self-start text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
          />
        </div>
      </header>

      <section aria-labelledby="titles">
        <h2 id="titles" className="mb-4 text-xl font-semibold">
          Titles <span className="text-base font-normal text-muted">({list.items.length})</span>
        </h2>
        {list.items.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {list.items.map((item) => {
              const summary = savedToSummary(item);
              return (
                <li key={item.id}>
                  <MediaCard item={summary} />
                  <RemoveFromList
                    listId={list.id}
                    mediaType={summary.mediaType}
                    tmdbId={summary.id}
                    title={summary.title}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-line p-6 text-sm text-muted">
            This list is empty. Open a movie or series and choose “Add to a list”.{" "}
            <Link href="/discover" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
              Discover titles
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
