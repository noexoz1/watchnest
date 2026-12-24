"use client";

import { useEffect, useRef } from "react";
import { createIntroScene } from "./intro-scene";
import { scheduleIntroSound, SOUND_LENGTH } from "./intro-sound";

// The home page's welcome screen and the intro that follows it.
//
// 1. Welcome: a dim wall of this week's posters, lit by a "torch" that follows
//    the mouse, with the logo and an Enter button.
// 2. Intro: the wall goes dark, a light passes behind the logo and leaves it
//    glowing (intro-scene.ts), then the screen opens like a curtain.
//
// The welcome screen exists because browsers block sound until the visitor has
// clicked something: pressing Enter is that click.
//
// BOOT_SCRIPT decides whether it shows and handles the buttons, and the
// animation is CSS (see globals.css). This component adds the sound, the torch,
// keyboard focus, skipping and the clean-up.

export function IntroSplash({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const splash = ref.current;
    if (!splash || !root.dataset.intro) return;

    let sound: ReturnType<typeof createSound> = null;
    // Prepared while the welcome screen is up, so Enter reacts at once.
    const scene = canvasRef.current && logoRef.current && createIntroScene(canvasRef.current, logoRef.current, splash);
    if (scene) splash.dataset.scene = "ready";
    const buttons = [...splash.querySelectorAll<HTMLButtonElement>("[data-enter]")];

    // Follows data-intro, which BOOT_SCRIPT may have changed before React was ready.
    const onStateChange = () => {
      const state = root.dataset.intro;
      if (state === "welcome") {
        buttons[0]?.focus({ preventScroll: true });
        sound ??= createSound(splash);
      }
      if (state === "play") {
        sound ??= createSound(splash);
        sound?.play();
      }
      if (state === "play" || state === "silent") scene?.start(() => elapsedSeconds(splash));
      if (state === "skip" || state === "silent") sound?.stop();
      // Keyboard users continue at the page content, not on a hidden button.
      if (state !== "welcome") document.getElementById("main")?.focus({ preventScroll: true });
    };
    const observer = new MutationObserver(onStateChange);
    observer.observe(root, { attributeFilter: ["data-intro"] });
    onStateChange();

    const onKeyDown = (event: KeyboardEvent) => {
      if (root.dataset.intro === "welcome") {
        // Like any dialog: Tab stays inside while it is open.
        if (event.key !== "Tab") return;
        event.preventDefault();
        const step = event.shiftKey ? -1 : 1;
        const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
        buttons[(current + step + buttons.length) % buttons.length]?.focus();
      } else if (!event.repeat && !["Tab", "Shift"].includes(event.key)) {
        skip(); // `repeat`: still holding the key that pressed Enter
      }
    };
    const skip = () => {
      const state = root.dataset.intro;
      if (state !== "play" && state !== "silent") return;
      // The second half of a double click on Enter is not a wish to skip.
      if (elapsedSeconds(splash) < 0.5) return;
      root.dataset.intro = "skip";
    };

    // The torch: CSS draws the light at --mx/--my.
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || root.dataset.intro !== "welcome") return;
      splash.style.setProperty("--mx", `${event.clientX}px`);
      splash.style.setProperty("--my", `${event.clientY}px`);
    };

    // Finished: drop the attribute so the intro doesn't replay when the user
    // navigates back to the home page. The last notes ring out.
    const onEnd = (event: AnimationEvent) => {
      if (event.target !== splash) return;
      scene?.stop();
      delete root.dataset.intro;
    };

    splash.addEventListener("animationend", onEnd);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", skip);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      observer.disconnect();
      scene?.stop();
      sound?.stop();
      splash.removeEventListener("animationend", onEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <div
      ref={ref}
      // Always the dark palette: a cinema is dark, also in the light theme.
      data-theme="dark"
      className="intro-splash fixed inset-0 z-[60] cursor-default select-none overflow-hidden bg-background text-foreground"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to WatchNest"
        className="intro-welcome absolute inset-0 flex items-center justify-center"
      >
        <div aria-hidden className="absolute inset-0 overflow-hidden">
          {children}
          <div className="intro-torch absolute inset-0" />
        </div>
        <div className="relative flex flex-col items-center px-4 text-center">
          <p className="font-display text-7xl leading-none tracking-wide sm:text-9xl">
            Watch<span className="text-accent-text">Nest</span>
          </p>
          <p className="mt-3 text-base text-subtle sm:text-lg">Every movie and series, in one place.</p>
          <button
            type="button"
            data-enter="play"
            className="intro-enter mt-9 rounded-full bg-accent px-12 py-4 text-lg font-semibold text-on-accent outline-none hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-4 focus-visible:ring-offset-background"
          >
            Enter
          </button>
          <button
            type="button"
            data-enter="silent"
            className="mt-5 rounded px-3 py-2 text-sm text-subtle underline-offset-4 hover:text-foreground hover:underline"
          >
            Enter without sound
          </button>
        </div>
      </div>

      {/* The curtain: two black halves with a line of light where they meet. */}
      <div aria-hidden className="intro-scene absolute inset-0">
        <div className="intro-curtain absolute inset-x-0 top-0 h-[50.1%] bg-black" />
        <div className="intro-curtain intro-curtain-bottom absolute inset-x-0 bottom-0 h-[50.1%] bg-black" />
        <div className="intro-seam absolute inset-x-0 top-1/2 h-px" />
        <div className="intro-stage absolute inset-0 flex items-center justify-center bg-black">
          {/* Shown as it is only without WebGL; otherwise the canvas draws it. */}
          <p ref={logoRef} className="intro-logo font-display uppercase leading-none tracking-wide">
            Watch<span className="text-accent-text">Nest</span>
          </p>
          <canvas ref={canvasRef} className="intro-canvas absolute inset-0 h-full w-full" />
        </div>
        <p className="intro-hint absolute inset-x-0 bottom-8 text-center text-xs text-muted">
          <span className="pointer-coarse:hidden">Press any key to skip</span>
          <span className="hidden pointer-coarse:inline">Tap to skip</span>
        </p>
      </div>
    </div>
  );
}

// The CSS animation is the clock that the picture and the sound follow.
function elapsedSeconds(splash: HTMLElement) {
  return Number(splash.getAnimations()[0]?.currentTime ?? 0) / 1000;
}

// Plays the sound in step with the animation, wherever that is right now.
// Opening the audio system can take 0.2 s, so it is created (paused) while the
// welcome screen is up; doing it on the click would freeze the first frames.
function createSound(splash: HTMLElement) {
  if (typeof AudioContext === "undefined") return null;
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);

  let scheduled = false;
  let cleanup: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if (scheduled || ctx.state !== "running") return;
    scheduled = true;
    const elapsed = elapsedSeconds(splash);
    // The sound is timed to the picture: too late for the start, stay silent.
    if (elapsed > 0.6) return;
    scheduleIntroSound(ctx, master, ctx.currentTime - elapsed);
    // Frees the audio hardware once the last echo has faded.
    cleanup = setTimeout(stop, SOUND_LENGTH * 1000);
  };
  const stop = () => {
    clearTimeout(cleanup);
    ctx.removeEventListener("statechange", schedule);
    if (ctx.state === "closed") return;
    // A quick fade: cutting a sound off mid-wave makes a click.
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    setTimeout(() => void ctx.close().catch(() => {}), 350);
  };
  const play = () => {
    ctx.addEventListener("statechange", schedule);
    schedule();
    ctx.resume().catch(() => {}); // stays silent if the browser says no
  };
  return { play, stop };
}
