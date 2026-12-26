import { type InputHTMLAttributes, useId } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
  /** Shows the hint in green with a check mark: this part is done. */
  hintDone?: boolean;
  /** Shown inside the field, at its right end. */
  end?: React.ReactNode;
};

export function FormField({ label, name, errors, hint, hintDone, end, ...inputProps }: Props) {
  // Not just the name: Next.js keeps the previous page hidden in the document, so
  // two pages with an "email" field would otherwise share one id.
  const id = `${useId()}-${name}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hasError = Boolean(errors?.length);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          aria-invalid={hasError}
          // Point only at the text that is actually shown: the hint is replaced by the error.
          aria-describedby={(hasError ? errorId : hint && hintId) || undefined}
          className={`w-full rounded-lg border border-line-strong bg-surface py-3 pl-4 outline-none transition-colors focus:border-focus focus:ring-2 focus:ring-focus/40 aria-invalid:border-danger ${end ? "pr-12" : "pr-4"}`}
          {...inputProps}
        />
        {end && <div className="absolute inset-y-0 right-1.5 flex items-center">{end}</div>}
      </div>
      {hint && !hasError && (
        <p id={hintId} className={`text-xs ${hintDone ? "text-success" : "text-muted"}`}>
          {hintDone && <span aria-hidden>✓ </span>}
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
