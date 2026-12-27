"use client";

import { useRef, useState } from "react";
import { useText } from "@/components/i18n/LocaleProvider";
import { suggestEmail } from "@/lib/email-typo";
import { FormField } from "./FormField";

/** Email field that asks "Did you mean …@gmail.com?" after a typing mistake. */
export function EmailField({ label, defaultValue = "", errors }: { label: string; defaultValue?: string; errors?: string[] }) {
  const { auth } = useText();
  const [value, setValue] = useState(defaultValue);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  function accept() {
    setValue(suggestion!);
    setSuggestion(null);
    // The button disappears; the focus must not get lost.
    boxRef.current?.querySelector("input")?.focus();
  }

  return (
    <div ref={boxRef}>
      <FormField
        label={label}
        name="email"
        type="email"
        autoComplete="email"
        required
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setSuggestion(null);
        }}
        // Not while typing: "gmail.co" is on the way to "gmail.com".
        onBlur={() => setSuggestion(suggestEmail(value))}
        errors={errors}
      />
      <div role="status">
        {suggestion && (
          <button
            type="button"
            onClick={accept}
            className="mt-2 break-all text-left text-sm text-subtle hover:text-foreground motion-safe:animate-fade-up"
          >
            {auth.didYouMean} <span className="font-medium text-accent-text underline underline-offset-4">{suggestion}</span>
          </button>
        )}
      </div>
    </div>
  );
}
