"use client";

import { useActionState, useState, useTransition } from "react";
import { updateProfile } from "@/app/actions/profile";
import { useText } from "@/components/i18n/LocaleProvider";
import { AVATAR_COLOR_KEYS, AVATAR_COLORS, type AvatarColor, DISPLAY_NAME_MAX } from "@/lib/profile";
import { Avatar } from "./Avatar";
import { PhotoPicker } from "./PhotoPicker";

// Display name + avatar colour, with a live preview of how the user will
// appear in the header and next to their reviews. A plain form posting to a
// Server Action, so it also works without JavaScript (minus the preview).
export function ProfileForm({
  username,
  displayName,
  color,
  photo,
}: {
  username: string;
  displayName: string | null;
  color: AvatarColor;
  photo: { id: string } | null;
}) {
  const t = useText();
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const [name, setName] = useState(displayName ?? "");
  const [picked, setPicked] = useState<AvatarColor>(color);
  const [, startTransition] = useTransition();
  // The name as it was when last submitted: its error disappears once the user edits it.
  const [submittedName, setSubmittedName] = useState(name);
  const shown = name.trim() || username;
  const nameError = name === submittedName ? state?.fieldErrors?.displayName?.[0] : undefined;

  // Submitted by hand instead of letting React do it: after a form action React
  // resets the form, which put the browser's selected colour back to the old
  // one while the preview still showed the new one, so a second "Save" would
  // have stored the wrong colour (found in testing). Without JavaScript the
  // form still posts normally through `action`.
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    setSubmittedName(name);
    startTransition(() => action(formData));
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Preview. The photo is saved on its own as soon as it's chosen, so its
          buttons sit outside the form below. */}
      <div className="rounded-xl border border-line bg-surface p-5">
        <div className="flex items-center gap-4">
          <Avatar name={shown} color={picked} photo={photo} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-display text-4xl leading-none tracking-wide">{shown}</p>
            <p className="mt-1 text-sm text-muted">@{username} · {t.profileForm.preview}</p>
          </div>
        </div>
        <PhotoPicker hasPhoto={photo !== null} />
      </div>

      <form action={action} onSubmit={onSubmit} className="flex flex-col gap-8">

        <div className="flex flex-col gap-1.5">
          <label htmlFor="displayName" className="text-sm font-medium">
            {t.profileForm.displayName} <span className="font-normal text-muted">{t.optional}</span>
          </label>
          <input
            id="displayName"
            name="displayName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={DISPLAY_NAME_MAX}
            autoComplete="nickname"
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? "displayName-hint displayName-error" : "displayName-hint"}
            placeholder={username}
            className="rounded-md border border-line-strong bg-surface px-3 py-2 outline-none focus:border-focus focus:ring-2 focus:ring-focus/40"
          />
          <p id="displayName-hint" className="text-xs text-muted">
            {t.profileForm.hint(username)} {name.length}/{DISPLAY_NAME_MAX}
          </p>
          {nameError && (
            <p id="displayName-error" className="text-sm text-danger">
              {nameError}
            </p>
          )}
        </div>

        {/* A photo covers the colour, so there is nothing to choose; the saved
            colour is sent along unchanged and is back if the photo is removed. */}
        {photo ? (
          <input type="hidden" name="avatarColor" value={picked} />
        ) : (
          <fieldset>
            <legend className="mb-3 text-sm font-medium">{t.profileForm.colour}</legend>
            <div className="flex flex-wrap gap-3">
              {AVATAR_COLOR_KEYS.map((key) => (
                <label key={key} className="cursor-pointer" title={t.profileForm.colours[key]}>
                  <input
                    type="radio"
                    name="avatarColor"
                    value={key}
                    checked={picked === key}
                    onChange={() => setPicked(key)}
                    className="peer sr-only"
                  />
                  <span className="sr-only">{t.profileForm.colours[key]}</span>
                  {/* The ring marks the chosen colour; the check mark makes it clear without relying on colour alone. */}
                  <span
                    aria-hidden
                    className={`flex h-10 w-10 items-center justify-center rounded-full ring-offset-2 ring-offset-background motion-safe:transition peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus motion-safe:hover:scale-110 ${AVATAR_COLORS[key]}`}
                  >
                    {picked === key ? "✓" : ""}
                  </span>
                </label>
              ))}
            </div>
            {state?.fieldErrors?.avatarColor && (
              <p className="mt-2 text-sm text-danger">{state.fieldErrors.avatarColor[0]}</p>
            )}
          </fieldset>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            // Not `disabled`: that would drop keyboard focus while saving.
            aria-disabled={pending}
            className="rounded-md bg-accent px-5 py-2.5 font-medium text-on-accent hover:bg-accent-hover aria-disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
          >
            {pending ? t.saving : t.profileForm.save}
          </button>
          <p role="status" className={state?.fieldErrors ? "text-sm text-danger" : "text-sm text-success"}>
            {pending ? "" : state?.fieldErrors ? t.profileForm.fixField : (state?.message ?? "")}
          </p>
        </div>
      </form>
    </div>
  );
}
