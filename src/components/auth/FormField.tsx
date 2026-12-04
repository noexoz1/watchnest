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
        className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/40 aria-invalid:border-red-500"
        {...inputProps}
      />
      {hint && !hasError && (
        <p id={hintId} className="text-xs text-zinc-400">
          {hint}
        </p>
      )}
      {hasError && (
        <p id={errorId} className="text-sm text-red-400">
          {errors![0]}
        </p>
      )}
    </div>
  );
}
