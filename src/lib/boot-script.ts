// Runs in <head> before the first paint (see the root layout). Plain string so
// it can be inlined; it must stay tiny and must never throw.
//
// 1. Theme: apply the saved light/dark choice so the page doesn't flash.
// 2. Intro: play the home page intro once per browser session, never for
//    people who ask for reduced motion. Deciding here (not after React loads)
//    means the intro starts with the first paint instead of after hydration.
export const THEME_STORAGE_KEY = "theme";
export const INTRO_STORAGE_KEY = "intro-seen";

export const BOOT_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")d.dataset.theme=t;if(location.pathname==="/"&&!sessionStorage.getItem("${INTRO_STORAGE_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.setItem("${INTRO_STORAGE_KEY}","1");d.dataset.intro="play"}}catch(e){}`;
