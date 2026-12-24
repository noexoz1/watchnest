"use client";

import { useActionState } from "react";
import { register } from "@/app/actions/auth";
import { useText } from "@/components/i18n/LocaleProvider";
import { FormField } from "./FormField";
import { NextField } from "./NextField";

export function RegisterForm() {
  const t = useText();
  const [state, action, pending] = useActionState(register, undefined);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <NextField />
      <FormField
        label={t.auth.username}
        name="username"
        autoComplete="username"
        required
        defaultValue={state?.values?.username}
        errors={state?.fieldErrors?.username}
        hint={t.auth.usernameHint}
      />
      <FormField
        label={t.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <FormField
        label={t.auth.password}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.password}
        hint={t.auth.passwordHint}
      />
      {state?.message && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-md bg-accent px-4 py-2 font-medium text-on-accent hover:bg-accent-hover disabled:opacity-60"
      >
        {pending ? t.auth.creatingAccount : t.auth.createAccount}
      </button>
    </form>
  );
}
