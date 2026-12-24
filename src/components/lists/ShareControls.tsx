"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { setSharing } from "@/app/actions/lists";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

// `url` is the full share link, or null while the list is private.
export function ShareControls({ listId, url }: { listId: string; url: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  if (!url) {
    return (
      <form action={setSharing} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="listId" value={listId} />
        <input type="hidden" name="share" value="on" />
        <ShareButton />
        <p className="text-sm text-muted">Private: only you can see this list.</p>
      </form>
    );
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url!);
      setMessage("Link copied.");
    } catch {
      // Some browsers refuse; select the link so it can be copied by hand.
      inputRef.current?.select();
      setMessage("Press Ctrl+C (or ⌘C) to copy the link.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-subtle">
        Shared: anyone with this link can see the list and your display name, without an account.
      </p>
      <div className="flex max-w-xl gap-2">
        <input
          ref={inputRef}
          readOnly
          value={url}
          aria-label="Share link"
          onFocus={(e) => e.target.select()}
          className="min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-focus focus:ring-2 focus:ring-focus/40"
        />
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover motion-safe:transition motion-safe:active:scale-95"
        >
          Copy link
        </button>
      </div>
      <p role="status" className="text-sm text-success empty:hidden">
        {message}
      </p>
      <ConfirmButton
        action={setSharing}
        fields={{ listId, share: "off" }}
        label="Stop sharing"
        question="The link will stop working for good. Stop sharing?"
        confirmLabel="Yes, stop"
        pendingLabel="Stopping…"
        className="self-start text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
      />
    </div>
  );
}

function ShareButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
    >
      {pending ? "Creating link…" : "Share with a link"}
    </button>
  );
}
