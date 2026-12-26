"use client";

import { useEffect, useState } from "react";
import { checkNick } from "@/app/actions/auth";
import { useText } from "@/components/i18n/LocaleProvider";
import { NICK_MAX } from "@/lib/profile";
import { FormField } from "./FormField";

// The nick box: shortly after typing stops, the server says whether the nick is
// free. Saving checks again, so this is only there to help.
export function NickField({
  value,
  onChange,
  current,
  error,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  /** The nick this user already has; it needs no checking. */
  current?: string;
  /** What the server said when `error.nick` was submitted. */
  error?: { nick: string; message: string };
  autoFocus?: boolean;
}) {
  const { auth } = useText();
  const [checked, setChecked] = useState<{ value: string; ok: boolean; message: string }>();
  const nick = value.trim();
  const needsCheck = nick.length > 0 && nick !== current;

  useEffect(() => {
    if (!needsCheck) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const result = await checkNick(nick);
        if (!stale) setChecked({ value: nick, ...result });
      } catch {
        // Offline or similar: saving will report the problem.
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [nick, needsCheck]);

  // An answer counts only for the text it was about.
  const answer = needsCheck && checked?.value === nick ? checked : undefined;
  const problem = answer && !answer.ok ? answer.message : error?.nick === value ? error.message : undefined;
  const free = Boolean(answer?.ok) && !problem;

  return (
    <>
      <FormField
        label={auth.nick}
        name="nick"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={NICK_MAX}
        autoComplete="nickname"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus={autoFocus}
        errors={problem ? [problem] : undefined}
        hint={free ? answer!.message : needsCheck && !answer && nick.length >= 3 ? auth.nickChecking : auth.nickHint}
        hintDone={free}
      />
      {/* The answer arrives by itself, so it is read out too. */}
      <p role="status" className="sr-only">
        {problem ?? answer?.message}
      </p>
    </>
  );
}
