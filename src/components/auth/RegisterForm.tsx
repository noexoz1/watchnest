"use client";

import { useActionState, useState } from "react";
import { register } from "@/app/actions/auth";
import { useText } from "@/components/i18n/LocaleProvider";
import { PASSWORD_MIN } from "@/lib/validation/auth";
import { FormField } from "./FormField";
import { NextField } from "./NextField";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { useKeptForm } from "./useKeptForm";

// Email and password only; the nick is chosen on the next page (/welcome).
export function RegisterForm() {
  const t = useText();
  const [state, action, pending] = useActionState(register, undefined);
  const form = useKeptForm(action, pending);
  // Kept here only to say while typing whether the passwords are long enough
  // and the same. The server checks both again.
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const longEnough = password.length >= PASSWORD_MIN;
  const same = password === confirm;

  return (
    <form {...form} className="flex flex-col gap-5" noValidate>
      <NextField />
      <FormField
        label={t.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <PasswordField
        label={t.auth.password}
        name="password"
        autoComplete="new-password"
        required
        onChange={(event) => setPassword(event.target.value)}
        // An error goes away as soon as the problem it describes is solved.
        errors={longEnough && password.length <= 128 ? undefined : state?.fieldErrors?.password}
        hint={t.auth.passwordHint}
        hintDone={longEnough}
      />
      <PasswordField
        label={t.auth.passwordConfirm}
        name="passwordConfirm"
        autoComplete="new-password"
        required
        onChange={(event) => setConfirm(event.target.value)}
        errors={same ? undefined : state?.fieldErrors?.passwordConfirm}
        hint={confirm ? (same ? t.auth.passwordsMatch : t.auth.passwordsDiffer) : undefined}
        hintDone={same}
      />
      {state?.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <SubmitButton pending={pending}>{pending ? t.auth.creatingAccount : t.auth.createAccount}</SubmitButton>
    </form>
  );
}
