"use client";

import { useState } from "react";
import { useText } from "@/components/i18n/LocaleProvider";
import { FormField } from "./FormField";

// A password box with an eye button to check what was typed.
export function PasswordField(props: Omit<React.ComponentProps<typeof FormField>, "type" | "end">) {
  const { auth } = useText();
  const [visible, setVisible] = useState(false);

  return (
    <FormField
      {...props}
      type={visible ? "text" : "password"}
      autoCapitalize="none"
      spellCheck={false}
      end={
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={`${visible ? auth.hidePassword : auth.showPassword} (${props.label})`}
          className="rounded-md p-2 text-muted hover:text-foreground"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M4 4l16 16" />}
          </svg>
        </button>
      }
    />
  );
}
