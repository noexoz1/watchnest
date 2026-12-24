"use client";

import { useFormStatus } from "react-dom";
import { useText } from "@/components/i18n/LocaleProvider";
import { removeFromList } from "@/app/actions/lists";
import type { MediaType } from "@/lib/tmdb/types";

// No confirmation: unlike deleting a review, adding the title back is one click.
export function RemoveFromList({
  listId,
  mediaType,
  tmdbId,
  title,
}: {
  listId: string;
  mediaType: MediaType;
  tmdbId: number;
  title: string;
}) {
  return (
    <form action={removeFromList}>
      <input type="hidden" name="listId" value={listId} />
      <input type="hidden" name="mediaType" value={mediaType} />
      <input type="hidden" name="tmdbId" value={tmdbId} />
      <RemoveButton title={title} />
    </form>
  );
}

function RemoveButton({ title }: { title: string }) {
  const t = useText();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={t.lists.removeLabel(title)}
      className="mt-1 py-1 text-xs text-muted underline-offset-4 hover:text-danger hover:underline disabled:opacity-60"
    >
      {pending ? t.lists.removing : t.lists.remove}
    </button>
  );
}
