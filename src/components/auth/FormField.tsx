import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
};

export function FormField({ label, name, errors, hint, ...inputProps }: Props) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const hasError = Boolean(errors?.length);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={hasError}
        // Point only at the text that is actually shown: the hint is replaced by the error.
        aria-describedby={(hasError ? errorId : hint && hintId) || undefined}
        className="rounded-md border border-line-strong bg-surface px-3 py-2 outline-none focus:border-focus focus:ring-2 focus:ring-focus/40 aria-invalid:border-danger"
        {...inputProps}
      />
      {hint && !hasError && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className="text-sm text-danger">
          {errors![0]}
        </p>
      )}
    </div>
  );
}
