export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      // Not `disabled`: that would drop keyboard focus while the form is being sent.
      aria-disabled={pending}
      className="mt-2 rounded-lg bg-accent px-4 py-3 font-semibold text-on-accent hover:bg-accent-hover aria-disabled:opacity-60 motion-safe:transition motion-safe:active:scale-[0.98]"
    >
      {children}
    </button>
  );
}
