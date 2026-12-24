"use client";

import { useActionState } from "react";
import { deleteReviewAsAdmin } from "@/app/actions/admin";
import { useText } from "@/components/i18n/LocaleProvider";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

export function DeleteReviewButton({ reviewId, label }: { reviewId: string; label: string }) {
  const { adminDelete } = useText();
  const [state, action] = useActionState(deleteReviewAsAdmin, null);

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <ConfirmButton
        action={action}
        fields={{ reviewId }}
        label={adminDelete.delete}
        ariaLabel={adminDelete.label(label)}
        question={adminDelete.question}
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
