"use client";

import Image from "next/image";
import Link from "@/components/i18n/Link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useText } from "@/components/i18n/LocaleProvider";
import { CheckIcon, EyeIcon, PlusIcon } from "@/components/library/icons";
import { HeartIcon } from "@/components/library/HeartIcon";
import { useLibrary } from "@/components/library/library-store";
import { useQuickAdd } from "@/components/library/useQuickAdd";
import { formatScore } from "@/lib/i18n/config";
import type { PreviewData } from "./MediaCard";

const WIDTH = 320; // px, matches w-80
const REST = 750; // ms the mouse must stay still on a card before the preview opens
const JITTER = 6; // px of movement still counted as "still"
const MARGIN = 12; // px kept free at the edges of the window

type Open = { data: PreviewData; rect: DOMRect };

// When the mouse rests on a poster card, a larger card grows out of it with the
// backdrop, rating, summary, an add-to-watchlist button and a details link.
// This is the only quick-add control: an earlier "+" on the card itself got
// covered by the preview just as the user reached for it.
//
// Like TiltLayer, it is one component for the whole site: it reads the card's
// data-preview attribute, so the cards stay plain server-rendered HTML.
// Mouse only: on touch screens a tap simply opens the page. It is an extra for
// mouse users, so it's hidden from screen readers and skipped by the keyboard
// (aria-hidden, tabIndex -1); the same actions are on the title's details page.
export function HoverPreview() {
  const [open, setOpen] = useState<Open | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fineMouse = matchMedia("(hover: hover) and (pointer: fine)");
    let current: HTMLElement | null = null;
    let showTimer = 0;
    let hideTimer = 0;
    let anchor = { x: 0, y: 0 }; // where the mouse was when the rest timer started

    const close = () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      current = null;
      setOpen(null);
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !fineMouse.matches) return;
      const target = event.target as Element;
      if (panelRef.current?.contains(target)) {
        clearTimeout(hideTimer); // moved onto the preview: keep it
        return;
      }
      const card = target.closest<HTMLElement>("[data-preview]");
      if (card === current) {
        clearTimeout(hideTimer);
        return;
      }
      current = card;
      clearTimeout(showTimer);
      hideTimer = window.setTimeout(() => setOpen(null), 120);
      if (card) startRest(event);
    };

    // Hover intent: the preview only opens once the mouse has rested on a card,
    // not while it is passing over cards on its way somewhere else. Every real
    // movement restarts the wait.
    const startRest = (event: PointerEvent) => {
      anchor = { x: event.clientX, y: event.clientY };
      clearTimeout(showTimer);
      showTimer = window.setTimeout(show, REST);
    };
    const onMove = (event: PointerEvent) => {
      if (!current || event.pointerType !== "mouse") return;
      if (panelRef.current?.contains(event.target as Node)) return; // using the open preview
      if (Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) > JITTER) startRest(event);
    };
    const show = () => {
      const card = current;
      if (!card) return;
      try {
        const data = JSON.parse(card.dataset.preview ?? "") as PreviewData;
        // Grow from the poster, not the whole card (which includes the title below it).
        const poster = card.querySelector("[data-tilt]") ?? card;
        setOpen({ data, rect: poster.getBoundingClientRect() });
      } catch {
        // Malformed data: no preview for this card.
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    // The panel is fixed in place, so close it when anything scrolls (rows too) or the page changes.
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("popstate", close);
    document.documentElement.addEventListener("pointerleave", close);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
      window.removeEventListener("popstate", close);
      document.documentElement.removeEventListener("pointerleave", close);
    };
  }, []);

  if (!open) return null;
  return (
    <PreviewPanel
      key={`${open.data.mediaType}-${open.data.id}`}
      open={open}
      panelRef={panelRef}
      onNavigate={() => setOpen(null)}
    />
  );
}

function PreviewPanel({
  open: { data, rect },
  panelRef,
  onNavigate,
}: {
  open: Open;
  panelRef: React.RefObject<HTMLDivElement | null>;
  onNavigate: () => void;
}) {
  const t = useText();
  // Centred on the poster, then pushed inside the window. The height is only
  // known after rendering, so the final position is set before the first paint.
  const centerX = rect.left + rect.width / 2;
  const left = Math.min(Math.max(centerX - WIDTH / 2, MARGIN), window.innerWidth - WIDTH - MARGIN);
  const [top, setTop] = useState(rect.top - 24);

  useLayoutEffect(() => {
    const height = panelRef.current?.offsetHeight ?? 0;
    const centred = rect.top + rect.height / 2 - height / 2;
    setTop(Math.min(Math.max(centred, MARGIN + 64), window.innerHeight - height - MARGIN));
  }, [panelRef, rect]);

  const style = {
    left,
    top,
    width: WIDTH,
    // Grow from the poster's centre and size.
    transformOrigin: `${centerX - left}px ${rect.top + rect.height / 2 - top}px`,
    "--from": rect.width / WIDTH,
  } as React.CSSProperties;

  return (
    <div
      ref={panelRef}
      aria-hidden
      style={style}
      className="fixed z-30 overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/50 motion-safe:animate-preview-in"
    >
      {/* The preview covers the card, so clicking anywhere on it (not only
          "Details") opens the page, just as clicking the card would have. */}
      <Link href={data.href} tabIndex={-1} onClick={onNavigate} className="group/preview block">
        <div className="relative aspect-video bg-surface-2">
          {data.backdrop && (
            <Image src={data.backdrop} alt="" fill sizes={`${WIDTH}px`} className="object-cover object-top" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
        </div>
        <div className="relative -mt-6 px-4">
          <p lang={data.titleLang} className="font-display text-3xl leading-none tracking-wide group-hover/preview:text-accent-text">
            {data.title}
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-muted">
            {data.meta}
            {data.rating && <span className="font-medium text-accent-text">★ {data.rating}</span>}
          </p>
          <PreviewMarks data={data} />
          {data.overview && <p className="mt-2 line-clamp-4 text-sm text-subtle">{data.overview}</p>}
        </div>
      </Link>
      <div className="px-4 pb-4">
        <div className="mt-3 flex items-center gap-2">
          <PreviewAddButton data={data} />
          <Link
            href={data.href}
            tabIndex={-1}
            onClick={onNavigate}
            className="rounded-md border border-line-strong px-3 py-1.5 text-sm hover:bg-surface-2 motion-safe:active:scale-95"
          >
            {t.card.details}
          </Link>
        </div>
      </div>
    </div>
  );
}

// The user's own rating and heart, if any.
function PreviewMarks({ data }: { data: PreviewData }) {
  const t = useText();
  const locale = useLocale();
  const { rating, liked } = useLibrary().marks[`${data.mediaType}-${data.id}`] ?? {};
  if (!rating && !liked) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
      {liked && <HeartIcon filled />}
      {[liked && t.card.liked, rating && t.card.yourRating(formatScore(rating, locale))].filter(Boolean).join(" · ")}
    </p>
  );
}

function PreviewAddButton({ data }: { data: PreviewData }) {
  const t = useText();
  const { ready, signedIn, status, pending, toggle, bursts } = useQuickAdd(data.mediaType, data.id, data.title);
  if (!ready) return null;

  if (status === "WATCHED") {
    return (
      <span className="flex items-center gap-1.5 rounded-md bg-surface-2 px-3 py-1.5 text-sm text-success">
        <EyeIcon size={16} /> {t.watched}
      </span>
    );
  }

  const added = status === "PLANNED";
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={toggle}
      aria-disabled={pending}
      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium motion-safe:transition motion-safe:active:scale-95 ${
        added ? "bg-accent text-on-accent hover:bg-accent-hover" : "bg-foreground text-background hover:opacity-90"
      }`}
    >
      {added ? (
        <CheckIcon key={bursts} size={16} className={bursts > 0 ? "motion-safe:animate-pop" : undefined} />
      ) : (
        <PlusIcon size={16} />
      )}
      {!signedIn ? t.card.logInToAdd : added ? t.card.onWatchlist : t.card.addToWatchlist}
    </button>
  );
}
