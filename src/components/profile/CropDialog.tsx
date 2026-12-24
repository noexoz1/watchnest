"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useText } from "@/components/i18n/LocaleProvider";
import { PHOTO_UPLOAD_SIZE } from "@/lib/profile";

const BOX = 256; // size of the crop area on screen, in CSS pixels
const MAX_ZOOM = 4;

// Which part of the picture is kept: its middle (in the picture's own pixels) and the zoom.
type View = { x: number; y: number; zoom: number };

// Lets the user place their picture in the round frame, then hands back the
// chosen square as a small JPEG. A native <dialog>: the browser keeps keyboard
// focus inside it and closes it on Escape.
export function CropDialog({
  source,
  onCancel,
  onUnreadable,
  onDone,
}: {
  source: string;
  onCancel: () => void;
  onUnreadable: () => void;
  onDone: (photo: Blob) => Promise<void>;
}) {
  const t = useText();
  const titleId = useId();
  const hintId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  // Screen pixels per picture pixel. At zoom 1 the shorter side fills the frame.
  const scaleFor = (zoom: number) => (size ? (BOX / Math.min(size.width, size.height)) * zoom : 1);
  const scale = scaleFor(view.zoom);

  // Moves or zooms, keeping the picture's edges outside the frame.
  function change(update: (current: View) => View) {
    if (!size || saving) return;
    setView((current) => {
      const next = update(current);
      const half = BOX / 2 / scaleFor(next.zoom);
      return {
        zoom: next.zoom,
        x: Math.min(Math.max(next.x, half), size.width - half),
        y: Math.min(Math.max(next.y, half), size.height - half),
      };
    });
  }
  const moveBy = (dx: number, dy: number) => change((v) => ({ ...v, x: v.x + dx / scale, y: v.y + dy / scale }));

  function onPointerMove(event: React.PointerEvent) {
    const start = drag.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 4) return; // a shaky tap, not a drag
    drag.current = { x: event.clientX, y: event.clientY, moved: true };
    moveBy(-dx, -dy);
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    // A tap puts that spot in the middle, for people who can't drag.
    if (drag.current && !drag.current.moved) {
      const frame = event.currentTarget.getBoundingClientRect();
      moveBy(event.clientX - frame.left - BOX / 2, event.clientY - frame.top - BOX / 2);
    }
    drag.current = null;
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const step = event.shiftKey ? 40 : 10;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    moveBy(...move);
  }

  async function save() {
    const image = imageRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PHOTO_UPLOAD_SIZE;
    const context = canvas.getContext("2d");
    if (!image || !size || !context || saving) return;
    setSaving(true);
    context.fillStyle = "#27272a"; // behind transparent pictures; JPEG would make it black
    context.fillRect(0, 0, PHOTO_UPLOAD_SIZE, PHOTO_UPLOAD_SIZE);
    context.imageSmoothingQuality = "high";
    const side = BOX / scale;
    context.drawImage(image, view.x - side / 2, view.y - side / 2, side, side, 0, 0, PHOTO_UPLOAD_SIZE, PHOTO_UPLOAD_SIZE);
    const photo = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (photo) await onDone(photo);
    else onUnreadable();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onCancel();
      }}
      className="m-auto w-[min(22rem,calc(100vw-1rem))] rounded-xl border border-line bg-surface p-5 text-foreground shadow-2xl shadow-black/60 backdrop:bg-black/70"
    >
      <h2 id={titleId} className="font-display text-3xl leading-none tracking-wide">
        {t.photo.cropTitle}
      </h2>
      <div
        role="group"
        tabIndex={0}
        aria-label={t.photo.cropArea}
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, moved: false };
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        style={{ width: BOX, height: BOX }}
        className="relative mx-auto mt-4 cursor-grab touch-none select-none overflow-hidden rounded-lg bg-surface-2 outline-none focus-visible:ring-2 focus-visible:ring-focus active:cursor-grabbing"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a file from the user's own device, nothing to optimise */}
        <img
          ref={imageRef}
          src={source}
          alt=""
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
            if (!width || !height) return onUnreadable();
            setSize({ width, height });
            setView({ x: width / 2, y: height / 2, zoom: 1 });
          }}
          onError={onUnreadable}
          className="absolute left-0 top-0 max-w-none origin-top-left"
          style={
            size
              ? {
                  width: size.width * scale,
                  height: size.height * scale,
                  transform: `translate(${BOX / 2 - view.x * scale}px, ${BOX / 2 - view.y * scale}px)`,
                }
              : { visibility: "hidden" }
          }
        />
        {/* Darkens what falls outside the circle. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/80 shadow-[0_0_0_200px_rgb(0_0_0/0.6)]"
        />
      </div>
      <p id={hintId} className="mt-3 text-xs text-muted">
        {t.photo.cropHint}
      </p>
      <label className="mt-4 flex items-center gap-3 text-sm">
        {t.photo.zoom}
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.05}
          value={view.zoom}
          onChange={(event) => {
            const zoom = Number(event.target.value);
            change((v) => ({ ...v, zoom }));
          }}
          className="min-w-0 flex-1 accent-accent"
        />
      </label>
      <div className="mt-5 flex justify-end gap-3 text-sm">
        <button
          type="button"
          onClick={() => !saving && onCancel()}
          aria-disabled={saving}
          className="rounded-md border border-line-strong px-4 py-2 hover:bg-surface-2 aria-disabled:opacity-60"
        >
          {t.cancel}
        </button>
        <button
          type="button"
          onClick={save}
          aria-disabled={saving || !size}
          className="rounded-md bg-accent px-4 py-2 font-medium text-on-accent hover:bg-accent-hover aria-disabled:opacity-60 motion-safe:transition motion-safe:active:scale-95"
        >
          {saving ? t.saving : t.photo.use}
        </button>
      </div>
    </dialog>
  );
}
