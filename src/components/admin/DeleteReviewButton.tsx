"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteReviewAsAdmin } from "@/app/actions/admin";

// Two steps, because deleting someone else's review can't be undone: the
// first click only asks for confirmation; "Cancel" gets focus so pressing
// Enter twice by accident doesn't delete anything.
export function DeleteReviewButton({ reviewId, label }: { reviewId: string; label: string }) {
  const [state, action, pending] = useActionState(deleteReviewAsAdmin, null);
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  function cancel() {
    setConfirming(false);
    // Put focus back where it was instead of losing it to the page.
    requestAnimationFrame(() => deleteRef.current?.focus());
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {confirming ? (
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="reviewId" value={reviewId} />
          <span className="text-muted">Delete this review?</span>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {pending ? "Deleting…" : "Yes, delete"}
          </button>
          <button
            ref={cancelRef}
            type="button"
            onClick={cancel}
            disabled={pending}
            className="rounded-md border border-line-strong px-3 py-1.5 hover:bg-surface-2"
          >
            Cancel
          </button>
        </form>
      ) : (
        <button
          ref={deleteRef}
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete review: ${label}`}
          className="rounded-md border border-line-strong px-3 py-1.5 hover:bg-surface-2"
        >
          Delete
        </button>
      )}
      {/* Announced to screen readers; only failures stay visible (a deleted
          review disappears from the list on its own). */}
      <p role="status" className={state && !state.ok ? "text-danger" : "sr-only"}>
        {state?.message}
      </p>
    </div>
  );
}
