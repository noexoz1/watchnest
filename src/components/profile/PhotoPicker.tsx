"use client";

import { useRef, useState } from "react";
import { removeProfilePhoto, updateProfilePhoto } from "@/app/actions/profile";
import { useText } from "@/components/i18n/LocaleProvider";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import type { PhotoState } from "@/lib/validation/profile";
import { CropDialog } from "./CropDialog";

// "Add/Change photo" and "Remove photo". A chosen file opens the crop window;
// only the cropped square is uploaded, never the original file.
export function PhotoPicker({ hasPhoto }: { hasPhoto: boolean }) {
  const t = useText();
  const [source, setSource] = useState<string | null>(null);
  const [status, setStatus] = useState<PhotoState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLButtonElement>(null);

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so choosing the same file again works
    if (!file) return;
    setStatus(null);
    setSource(URL.createObjectURL(file));
  }

  function close(result?: PhotoState) {
    if (source) URL.revokeObjectURL(source);
    setSource(null);
    if (result) setStatus(result);
    // After the window is gone: nothing behind an open one can take focus.
    requestAnimationFrame(() => chooseRef.current?.focus());
  }

  async function upload(photo: Blob) {
    const formData = new FormData();
    formData.set("photo", photo, "photo.jpg");
    try {
      close(await updateProfilePhoto(formData));
    } catch {
      close({ ok: false, message: t.photo.failed });
    }
  }

  async function remove() {
    try {
      setStatus(await removeProfilePhoto());
    } catch {
      setStatus({ ok: false, message: t.photo.failed });
    }
    chooseRef.current?.focus();
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={onFile}
        hidden
      />
      <button
        ref={chooseRef}
        type="button"
        onClick={() => inputRef.current?.click()}
        className="rounded-md border border-line-strong px-3 py-1.5 hover:bg-surface-2 motion-safe:transition motion-safe:active:scale-95"
      >
        {hasPhoto ? t.photo.change : t.photo.add}
      </button>
      {hasPhoto && (
        <ConfirmButton
          action={remove}
          fields={{}}
          label={t.photo.remove}
          question={t.photo.removeQuestion}
          confirmLabel={t.photo.removeConfirm}
          pendingLabel={t.photo.removing}
          className="rounded-md px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-foreground"
        />
      )}
      <p role="status" className={status?.ok ? "text-success" : "text-danger"}>
        {status?.message}
      </p>
      {source && (
        <CropDialog
          source={source}
          onCancel={() => close()}
          onUnreadable={() => close({ ok: false, message: t.photo.unreadable })}
          onDone={upload}
        />
      )}
    </div>
  );
}
