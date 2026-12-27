"use client";

import Image from "next/image";
import Link from "@/components/i18n/Link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useText } from "@/components/i18n/LocaleProvider";
import { WatchlistButton } from "@/components/library/WatchlistButton";
import { IntentLink } from "@/components/media/IntentLink";
import type { MemoryPick } from "@/lib/data/memories";
import type { Locale } from "@/lib/i18n/config";

export type Memory = Pick<MemoryPick, "id" | "mood" | "video" | "focus"> & {
  title: string;
  titleLang: Locale;
  facts: string;
  line: string;
  href: string;
  still: string;
};

const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";

// Four films a day, one at a time in a calm "cinema screen": nothing is written on
// the picture, the text stands below it. The clip opens in the same frame, so
// the page doesn't move.
//
// While a clip plays, the rest of the page dims like the lights in a cinema
// (data-cinema, globals.css). Its two buttons are above the frame: YouTube's rules
// don't allow anything on top of the player.
//
// The clip starts on a click, not by itself: nothing is loaded from YouTube
// before that (see TrailerButton), and browsers only allow sound after a click.
export function MemoryStage({ films }: { films: Memory[] }) {
  const t = useText().memories;
  const [currentId, setCurrentId] = useState(films[0].id);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  // Stills seen so far stay in the page, so going back to one is instant.
  const [seen, setSeen] = useState([films[0].id]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const playRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const film = films.find((f) => f.id === currentId) ?? films[0];

  function show(id: number) {
    setCurrentId(id);
    setSeen((ids) => (ids.includes(id) ? ids : [...ids, id]));
  }

  // The button that was pressed disappears, so the focus goes to its counterpart.
  function play() {
    setPlaying(true);
    requestAnimationFrame(() => {
      stopRef.current?.focus({ preventScroll: true });
      // Moves only if a part of the frame or its buttons is off the screen.
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      screenRef.current?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
    });
  }
  function stop() {
    setPlaying(false);
    requestAnimationFrame(() => playRef.current?.focus({ preventScroll: true }));
  }

  // Next.js keeps a page you leave in the background; the clip must not play on there.
  useLayoutEffect(() => () => setPlaying(false), []);

  return (
    <section
      data-reveal
      data-cinema={playing || undefined}
      aria-labelledby="memories-heading"
      onKeyDown={(event) => {
        if (playing && event.key === "Escape") stop();
      }}
    >
      <div ref={screenRef} className="scroll-mb-4 scroll-mt-20">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2 id="memories-heading" className="font-display text-3xl tracking-wide sm:text-4xl">
            {t.heading}
          </h2>
          {playing ? (
            <div className="flex gap-2 motion-safe:animate-fade-up">
              <button type="button" onClick={() => setMuted(!muted)} className={CONTROL}>
                <SoundIcon muted={muted} />
                {muted ? t.soundOn : t.soundOff}
              </button>
              <button ref={stopRef} type="button" onClick={stop} className={CONTROL}>
                <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
                {t.close}
              </button>
            </div>
          ) : (
            <p className="text-sm text-muted">{t.daily}</p>
          )}
        </div>

        <div className="relative mt-4">
          {/* A soft light in the colours of the still, as if the screen lit the wall
              behind it. Made from a tiny copy: it is blurred anyway. */}
          <div aria-hidden className={`absolute inset-0 transition-opacity duration-1000 ${playing ? "opacity-60" : "opacity-35"}`}>
            {films
              .filter((f) => seen.includes(f.id))
              .map((f) => (
                <Image
                  key={f.id}
                  src={f.still}
                  alt=""
                  fill
                  sizes="64px"
                  className={`object-cover blur-3xl transition-opacity duration-1000 ${f.id === film.id ? "opacity-100" : "opacity-0"}`}
                />
              ))}
          </div>
          <div className="relative aspect-video max-h-[54svh] w-full overflow-hidden rounded-2xl bg-black">
            {playing ? (
              <MemoryPlayer key={film.id} film={film} muted={muted} onMutedChange={setMuted} onEnd={stop} />
            ) : (
              <>
                {films
                  .filter((f) => seen.includes(f.id))
                  .map((f) => (
                    <Image
                      key={f.id}
                      src={f.still}
                      alt=""
                      fill
                      draggable={false}
                      sizes="(min-width: 1152px) 1120px, 100vw"
                      style={{ objectPosition: `${f.focus}% 25%` }}
                      onLoad={() => setLoaded((ids) => (ids.includes(f.id) ? ids : [...ids, f.id]))}
                      className={`object-cover brightness-90 transition duration-1000 ease-out ${
                        f.id === film.id && loaded.includes(f.id) ? "opacity-100" : "opacity-0 motion-safe:scale-105"
                      }`}
                    />
                  ))}
                <button
                  ref={playRef}
                  type="button"
                  onClick={play}
                  aria-label={`${t.play[film.video.kind]}: ${film.title}`}
                  className="group absolute inset-0 flex items-center justify-center rounded-2xl -outline-offset-4"
                >
                  <span className="flex size-16 items-center justify-center rounded-full border border-white/40 bg-background/70 pl-1 text-white transition duration-300 group-hover:bg-accent group-hover:text-on-accent motion-safe:group-hover:scale-110 sm:size-20">
                    <svg aria-hidden viewBox="0 0 24 24" className="size-7 sm:size-9" fill="currentColor">
                      <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z" />
                    </svg>
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-6 lg:flex-row-reverse lg:items-start lg:justify-between">
        <ul aria-label={t.filmsLabel} className="grid shrink-0 grid-cols-4 gap-2 sm:gap-3 lg:w-[34rem]">
          {films.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                aria-pressed={f.id === film.id}
                aria-label={f.title}
                onClick={() => show(f.id)}
                className="relative block aspect-video w-full select-none overflow-hidden rounded-lg opacity-55 outline-offset-2 transition duration-300 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:ring-2 aria-pressed:ring-accent aria-pressed:ring-offset-2 aria-pressed:ring-offset-background"
              >
                {/* Not draggable: with the mouse, a copy of the picture came off the button. */}
                <Image src={f.still} alt="" fill draggable={false} sizes="(min-width: 1024px) 130px, 25vw" className="object-cover" />
              </button>
              <p aria-hidden className="mt-2 text-center text-xs text-muted">
                {t.moods[f.mood]}
              </p>
            </li>
          ))}
        </ul>

        <div>
          {/* The key replays the entrance for every film; the lines follow one another. */}
          <div key={film.id}>
            <h3 lang={film.titleLang} className="font-display text-4xl leading-none tracking-wide motion-safe:animate-fade-up sm:text-5xl">
              <Link href={film.href} className="transition-colors hover:text-accent-text">
                {film.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm text-muted motion-safe:animate-fade-up motion-safe:[animation-delay:80ms]">{film.facts}</p>
            <p className="mt-3 max-w-lg text-subtle motion-safe:animate-fade-up motion-safe:[animation-delay:160ms] sm:text-lg">
              {film.line}
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <IntentLink
              href={film.href}
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              {t.filmPage}
              <span aria-hidden>→</span>
            </IntentLink>
            <WatchlistButton mediaType="movie" tmdbId={film.id} title={film.title} className={BUTTON} />
          </div>
        </div>
      </div>
    </section>
  );
}

const CONTROL =
  "inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong bg-background/70 px-4 text-sm transition-colors hover:bg-surface-2";

const BUTTON =
  "inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 text-sm hover:bg-surface-2";

function send(frame: HTMLIFrameElement | null, message: object) {
  frame?.contentWindow?.postMessage(JSON.stringify(message), PLAYER_ORIGIN);
}
const command = (frame: HTMLIFrameElement | null, func: string) => send(frame, { event: "command", func, args: [] });

// YouTube's player, controlled with messages (its documented iframe API, but
// without loading YouTube's script into our page; the CSP wouldn't allow it).
function MemoryPlayer({
  film,
  muted,
  onMutedChange,
  onEnd,
}: {
  film: Memory;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
  onEnd: () => void;
}) {
  const t = useText();
  const locale = useLocale();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const visible = useRef(true);
  // The address must not change with the sound, or the clip would start again.
  const [src] = useState(
    () =>
      `${PLAYER_ORIGIN}/embed/${encodeURIComponent(film.video.key)}?` +
      new URLSearchParams({
        autoplay: "1",
        mute: muted ? "1" : "0",
        rel: "0",
        playsinline: "1",
        enablejsapi: "1",
        origin: window.location.origin,
        hl: locale,
        ...(film.video.start ? { start: String(film.video.start) } : {}),
        ...(film.video.end ? { end: String(film.video.end) } : {}),
      }),
  );

  useEffect(() => command(frameRef.current, muted ? "mute" : "unMute"), [muted]);

  // Back to the still when the clip ends; and our sound button follows the player's own.
  // The player forgets our `end` once someone seeks, so reaching it is also checked
  // here. Jumping past it on purpose keeps playing.
  const end = film.video.end;
  useEffect(() => {
    let last = 0;
    function onMessage(event: MessageEvent) {
      if (event.origin !== PLAYER_ORIGIN || event.source !== frameRef.current?.contentWindow) return;
      let info: { playerState?: number; muted?: boolean; currentTime?: number } | null = null;
      try {
        info = JSON.parse(String(event.data)).info;
      } catch {
        return;
      }
      if (!info) return;
      // Scrolled away while the player was still loading.
      if (info.playerState === 1 && !visible.current) command(frameRef.current, "pauseVideo");
      const time = info.currentTime ?? last;
      const reachedEnd = end !== undefined && last < end && time >= end && time < end + 2;
      last = time;
      if (info.playerState === 0 || reachedEnd) onEnd();
      else if (typeof info.muted === "boolean") onMutedChange(info.muted);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [end, onEnd, onMutedChange]);

  // Scrolling on pauses the clip, so it never plays unseen.
  useEffect(() => {
    const frame = frameRef.current!;
    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
      if (!entry.isIntersecting) command(frame, "pauseVideo");
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
      <iframe
        ref={frameRef}
        src={src}
        title={`${film.title}: ${t.memories.play[film.video.kind]}`}
        onLoad={() => send(frameRef.current, { event: "listening" })}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-full w-full motion-safe:animate-screen-on"
      />
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
      <path d={muted ? "m16 9.5 5 5m0-5-5 5" : "M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"} />
    </svg>
  );
}
