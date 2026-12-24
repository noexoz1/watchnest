"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

// A delete button in two steps, because deleting can't be undone: the first
// click only asks for confirmation. "Cancel" gets focus, so pressing Enter
// twice by accident doesn't delete anything.
export function ConfirmButton({
  action,
  fields,
  label,
  ariaLabel,
  question,
  confirmLabel = "Yes, delete",
  pendingLabel = "Deleting…",
  className,
}: {
  action: (formData: FormData) => void | Promise<void>;
  /** Sent with the form as hidden inputs. */
  fields: Record<string, string | number>;
  label: string;
  ariaLabel?: string;
  question: string;
  confirmLabel?: string;
  pendingLabel?: string;
  className?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  function cancel() {
    setConfirming(false);
    // Put focus back where it was instead of losing it to the page.
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  if (!confirming) {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={ariaLabel}
        className={className}
      >
        {label}
      </button>
    );
  }

  return (
    <form
      action={action}
      onKeyDown={(event) => {
        if (event.key === "Escape") cancel();
      }}
      className="flex flex-wrap items-center gap-2 text-sm"
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <ConfirmControls
        question={question}
        confirmLabel={confirmLabel}
        pendingLabel={pendingLabel}
        cancelRef={cancelRef}
        onCancel={cancel}
      />
    </form>
  );
}

// Separate component: useFormStatus only works inside the form it reports on.
function ConfirmControls({
  question,
  confirmLabel,
  pendingLabel,
  cancelRef,
  onCancel,
}: {
  question: string;
  confirmLabel: string;
  pendingLabel: string;
  cancelRef: React.RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
}) {
  const { pending } = useFormStatus();
  return (
    <>
      <span className="text-muted">{question}</span>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-700 disabled:opacity-60"
      >
        {pending ? pendingLabel : confirmLabel}
      </button>
      <button
        ref={cancelRef}
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="rounded-md border border-line-strong px-3 py-1.5 hover:bg-surface-2"
      >
        Cancel
      </button>
    </>
  );
}
