"use client";

import { useActionState, useState } from "react";
import { chooseNick } from "@/app/actions/auth";
import { useText } from "@/components/i18n/LocaleProvider";
import { Avatar } from "@/components/profile/Avatar";
import { NextField } from "./NextField";
import { NickField } from "./NickField";
import { SubmitButton } from "./SubmitButton";
import { useKeptForm } from "./useKeptForm";

export function NickForm({ color }: { color: string }) {
  const t = useText();
  const [state, action, pending] = useActionState(chooseNick, undefined);
  const form = useKeptForm(action, pending);
  const [nick, setNick] = useState("");

  return (
    <form {...form} className="flex flex-col gap-5" noValidate>
      <NextField />
      {/* Not in the poster font: that has capitals only, and nicks keep their small letters. */}
      <div className="flex items-center gap-4 rounded-xl border border-line bg-surface/60 p-4" aria-hidden>
        <Avatar name={nick || "?"} color={color} photo={null} size="lg" />
        <p className={`min-w-0 truncate text-2xl font-semibold ${nick ? "" : "text-muted"}`}>
          {nick || t.auth.nick}
        </p>
      </div>
      <NickField value={nick} onChange={setNick} error={state} autoFocus />
      <SubmitButton pending={pending}>{pending ? t.saving : t.auth.saveNick}</SubmitButton>
    </form>
  );
}
