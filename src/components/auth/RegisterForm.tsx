"use client";

import { useActionState } from "react";
import { register } from "@/app/actions/auth";
import { FormField } from "./FormField";
import { NextField } from "./NextField";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <NextField />
      <FormField
        label="Username"
        name="username"
        autoComplete="username"
        required
        defaultValue={state?.values?.username}
        errors={state?.fieldErrors?.username}
        hint="3–20 characters: letters, numbers, underscores."
      />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.password}
        hint="At least 8 characters."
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
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
