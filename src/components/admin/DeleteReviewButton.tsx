"use client";

import { useActionState } from "react";
import { deleteReviewAsAdmin } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

export function DeleteReviewButton({ reviewId, label }: { reviewId: string; label: string }) {
  const [state, action] = useActionState(deleteReviewAsAdmin, null);

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <ConfirmButton
        action={action}
        fields={{ reviewId }}
        label="Delete"
        ariaLabel={`Delete review: ${label}`}
        question="Delete this review?"
        className="rounded-md border border-line-strong px-3 py-1.5 hover:bg-surface-2"
      />
      {/* Announced to screen readers; only failures stay visible (a deleted
          review disappears from the list on its own). */}
      <p role="status" className={state && !state.ok ? "text-danger" : "sr-only"}>
        {state?.message}
      </p>
    </div>
  );
}
