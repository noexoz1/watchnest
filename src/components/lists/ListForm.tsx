"use client";

import { useActionState, useState, useTransition } from "react";
import { useText } from "@/components/i18n/LocaleProvider";
import { createList, updateList } from "@/app/actions/lists";
import { LIST_DESCRIPTION_MAX, LIST_NAME_MAX } from "@/lib/validation/lists";

const INPUT =
  "rounded-md border border-line-strong bg-surface px-3 py-2 outline-none focus:border-focus focus:ring-2 focus:ring-focus/40 aria-invalid:border-danger";

// Name + description. Without `list` it creates a new list, with it it edits that one.
export function ListForm({ list }: { list?: { id: string; name: string; description: string | null } }) {
  const t = useText();
  const [state, action, pending] = useActionState(list ? updateList : createList, undefined);
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [edited, setEdited] = useState(false);
  const [, startTransition] = useTransition();
  // A message belongs to what was submitted, so it goes away once the user edits again.
  const shown = edited ? undefined : state;

  // Submitted by hand because React resets a form after its action (see ProfileForm).
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    setEdited(false);
    startTransition(() => action(formData));
  }

  return (
    <form action={action} onSubmit={onSubmit} onChange={() => setEdited(true)} className="flex flex-col gap-4">
      {list && <input type="hidden" name="listId" value={list.id} />}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="list-name" className="text-sm font-medium">
          {t.lists.name}
        </label>
        <input
          id="list-name"
          name="name"
          required
          maxLength={LIST_NAME_MAX}
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.lists.namePlaceholder}
          aria-invalid={shown?.fieldErrors?.name ? true : undefined}
          aria-describedby={shown?.fieldErrors?.name ? "list-name-error" : undefined}
          className={INPUT}
        />
        {shown?.fieldErrors?.name && (
          <p id="list-name-error" className="text-sm text-danger">
            {shown.fieldErrors.name[0]}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="list-description" className="text-sm font-medium">
          {t.lists.description} <span className="font-normal text-muted">{t.optional}</span>
        </label>
        <textarea
          id="list-description"
          name="description"
          rows={2}
          maxLength={LIST_DESCRIPTION_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={shown?.fieldErrors?.description ? true : undefined}
          aria-describedby={shown?.fieldErrors?.description ? "list-description-error" : undefined}
          className={INPUT}
        />
        {shown?.fieldErrors?.description && (
          <p id="list-description-error" className="text-sm text-danger">
            {shown.fieldErrors.description[0]}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          // Not `disabled`: that would drop keyboard focus while saving.
          aria-disabled={pending}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover aria-disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
        >
          {pending ? t.saving : list ? t.lists.saveChanges : t.lists.createList}
        </button>
        <p role="status" className={shown?.ok ? "text-sm text-success" : "text-sm text-danger"}>
          {pending ? "" : shown?.message}
        </p>
      </div>
    </form>
  );
}
