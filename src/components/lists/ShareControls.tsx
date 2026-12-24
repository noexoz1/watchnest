"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useText } from "@/components/i18n/LocaleProvider";
import { setSharing } from "@/app/actions/lists";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

// `url` is the full share link, or null while the list is private.
export function ShareControls({ listId, url }: { listId: string; url: string | null }) {
  const t = useText();
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  if (!url) {
    return (
      <form action={setSharing} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="listId" value={listId} />
        <input type="hidden" name="share" value="on" />
        <ShareButton />
        <p className="text-sm text-muted">{t.lists.privateNote}</p>
      </form>
    );
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url!);
      setMessage(t.lists.copied);
    } catch {
      // Some browsers refuse; select the link so it can be copied by hand.
      inputRef.current?.select();
      setMessage(t.lists.copyByHand);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-subtle">
        {t.lists.sharedNote}
      </p>
      <div className="flex max-w-xl gap-2">
        <input
          ref={inputRef}
          readOnly
          value={url}
          aria-label={t.lists.linkLabel}
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-focus focus:ring-2 focus:ring-focus/40"
        />
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover motion-safe:transition motion-safe:active:scale-95"
        >
          {t.lists.copy}
        </button>
      </div>
      <p role="status" className="text-sm text-success empty:hidden">
        {message}
      </p>
      <ConfirmButton
        action={setSharing}
        fields={{ listId, share: "off" }}
        label={t.lists.stop}
        question={t.lists.stopQuestion}
        confirmLabel={t.lists.stopConfirm}
        pendingLabel={t.lists.stopping}
        className="self-start text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
      />
    </div>
  );
}

function ShareButton() {
  const t = useText();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
    >
      {pending ? t.lists.creatingLink : t.lists.share}
    </button>
  );
}
