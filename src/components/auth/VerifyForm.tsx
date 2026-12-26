"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { changeEmail, resendCode, verifyEmail } from "@/app/actions/auth";
import { useText } from "@/components/i18n/LocaleProvider";
import type { VerifyFormState } from "@/lib/validation/auth";
import { FormField } from "./FormField";
import { NextField } from "./NextField";
import { SubmitButton } from "./SubmitButton";
import { useKeptForm } from "./useKeptForm";

const SECONDARY =
  "rounded-lg border border-line-strong px-4 py-2.5 text-sm hover:bg-surface-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

export function VerifyForm({ email, sent, wait }: { email: string; sent: boolean; wait: number }) {
  const { auth } = useText();
  const [state, action, pending] = useActionState(verifyEmail, undefined);
  const form = useKeptForm(action, pending);
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState("");

  return (
    <div className="flex flex-col gap-6">
      <p className="break-words text-sm text-subtle">{sent ? auth.sentTo(email) : auth.notSent}</p>
      <form
        {...form}
        onSubmit={(event) => {
          setSubmitted(code);
          form.onSubmit(event);
        }}
        className="flex flex-col gap-5"
        noValidate
      >
        <NextField />
        <FormField
          label={auth.code}
          name="code"
          value={code}
          // Only digits, so a pasted "123 456" works too.
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          // Phones show the number keys and offer the code from the email.
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          autoFocus
          style={{ fontSize: "1.5rem", letterSpacing: "0.5em", fontVariantNumeric: "tabular-nums" }}
          errors={state && !pending && code === submitted ? [state.message] : undefined}
        />
        <SubmitButton pending={pending}>{pending ? auth.verifying : auth.verify}</SubmitButton>
      </form>
      {/* A new address or a new code starts the countdown again. */}
      <OtherOptions key={email} wait={wait} />
    </div>
  );
}

function OtherOptions({ wait }: { wait: number }) {
  const { auth } = useText();
  const [seconds, setSeconds] = useState(wait);
  const [result, setResult] = useState<VerifyFormState>();
  const [sending, startSending] = useTransition();
  const [open, setOpen] = useState(false);
  const [changed, change, changing] = useActionState(changeEmail, undefined);
  const form = useKeptForm(change, changing);

  const counting = seconds > 0;
  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [counting]);

  function resend() {
    if (sending || counting) return;
    startSending(async () => {
      const answer = await resendCode();
      setResult(answer);
      if (answer?.ok) setSeconds(60);
    });
  }

  return (
    <div className="flex flex-col gap-4 border-t border-line pt-5">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={resend} aria-disabled={sending || counting} className={SECONDARY}>
          {sending ? auth.sending : counting ? auth.resendIn(seconds) : auth.resend}
        </button>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={SECONDARY}>
          {auth.wrongAddress}
        </button>
      </div>
      <p role="status" className={`text-sm empty:hidden ${result?.ok ? "text-success" : "text-danger"}`}>
        {sending ? "" : result?.message}
      </p>
      {open && (
        <form {...form} className="flex flex-col gap-3" noValidate>
          <FormField
            label={auth.newEmail}
            name="email"
            type="email"
            autoComplete="email"
            required
            errors={changed && !changed.ok && !changing ? [changed.message] : undefined}
          />
          <SubmitButton pending={changing}>{changing ? auth.sending : auth.changeEmail}</SubmitButton>
        </form>
      )}
    </div>
  );
}
