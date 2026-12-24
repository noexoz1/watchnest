"use client";

import Link from "@/components/i18n/Link";
import { useOptimistic, useState, useTransition } from "react";
import { useText } from "@/components/i18n/LocaleProvider";
import { createListWithTitle, type ListActionResult, setInList } from "@/app/actions/lists";
import type { MediaType } from "@/lib/tmdb/types";
import { LIST_NAME_MAX } from "@/lib/validation/lists";

type ListOption = { id: string; name: string; included: boolean };

// "Add to a list" on a title's page: one checkbox per list plus a field for a
// new one. A native <details>, so opening it needs no JavaScript of our own.
export function AddToLists({
  mediaType,
  tmdbId,
  lists,
}: {
  mediaType: MediaType;
  tmdbId: number;
  lists: ListOption[];
}) {
  const t = useText();
  // Checkboxes react at once; if saving fails they jump back to the saved state.
  const [shown, change] = useOptimistic(lists, (current, next: { id: string; included: boolean }) =>
    current.map((list) => (list.id === next.id ? { ...list, included: next.included } : list)),
  );
  const [, startTransition] = useTransition();
  const [creating, startCreating] = useTransition();
  const [name, setName] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const count = shown.filter((list) => list.included).length;

  async function run(request: Promise<ListActionResult>, success: string) {
    try {
      const result = await request;
      setStatus(result.ok ? { ok: true, text: success } : { ok: false, text: result.error });
      return result.ok;
    } catch {
      setStatus({ ok: false, text: t.lists.failed });
      return false;
    }
  }

  function toggle(list: ListOption, included: boolean) {
    setStatus(null);
    startTransition(async () => {
      change({ id: list.id, included });
      await run(
        setInList({ listId: list.id, mediaType, tmdbId, included }),
        included ? t.lists.addedTo(list.name) : t.lists.removedFrom(list.name),
      );
    });
  }

  function create(event: React.FormEvent) {
    event.preventDefault();
    const newName = name.trim();
    if (!newName || creating) return;
    setStatus(null);
    startCreating(async () => {
      if (await run(createListWithTitle({ name: newName, mediaType, tmdbId }), t.lists.addedTo(newName))) setName("");
    });
  }

  return (
    <details className="group rounded-md border border-line-strong">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md px-4 py-2 text-sm hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <span>{count ? t.lists.onLists(count) : t.lists.add}</span>
        <span aria-hidden className="text-muted group-open:rotate-180 motion-safe:transition-transform">
          ▾
        </span>
      </summary>
      <div className="flex flex-col gap-3 border-t border-line p-4">
        {shown.length > 0 && (
          <ul aria-label={t.yourLists} className="flex max-h-56 flex-col gap-1 overflow-y-auto">
            {shown.map((list) => (
              <li key={list.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded px-1 py-1.5 text-sm hover:bg-surface-2">
                  <input
                    type="checkbox"
                    checked={list.included}
                    onChange={(e) => toggle(list, e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-accent"
                  />
                  <span className="min-w-0 break-words">{list.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={create} className="flex gap-2">
          <input
            aria-label={t.lists.newNameLabel}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={LIST_NAME_MAX}
            autoComplete="off"
            placeholder={t.lists.newNamePlaceholder}
            className="min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-focus focus:ring-2 focus:ring-focus/40"
          />
          <button
            type="submit"
            aria-disabled={creating || !name.trim()}
            className="shrink-0 rounded-md border border-line-strong px-3 py-2 text-sm hover:bg-surface-2 aria-disabled:opacity-60"
          >
            {creating ? t.lists.creating : t.lists.create}
          </button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p role="status" className={status?.ok ? "text-success" : "text-danger"}>
            {status?.text}
          </p>
          <Link href="/lists" className="text-muted underline underline-offset-4 hover:text-foreground">
            {t.myLists}
          </Link>
        </div>
      </div>
    </details>
  );
}
