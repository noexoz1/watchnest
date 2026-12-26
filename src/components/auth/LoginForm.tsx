"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { useText } from "@/components/i18n/LocaleProvider";
import { FormField } from "./FormField";
import { NextField } from "./NextField";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { useKeptForm } from "./useKeptForm";

export function LoginForm() {
  const t = useText();
  const [state, action, pending] = useActionState(login, undefined);
  const form = useKeptForm(action, pending);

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
        autoComplete="current-password"
        required
        errors={state?.fieldErrors?.password}
      />
      {state?.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <SubmitButton pending={pending}>{pending ? t.auth.loggingIn : t.logIn}</SubmitButton>
    </form>
  );
}
