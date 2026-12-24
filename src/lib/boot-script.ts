// Runs in <head> before the first paint (see the root layout). Plain string so
// it can be inlined; it must stay tiny and must never throw.
//
// 1. Theme: apply the saved light/dark choice so the page doesn't flash.
// 2. Welcome screen: shown on the home page once a day, never for people who
//    ask for reduced motion, nor for search engine crawlers, which should see
//    the page itself. Deciding here (not after React loads) means the home page
//    never flashes up first.
//
// data-intro on <html> is the only state; the CSS and IntroSplash follow it:
//   welcome -> play (with sound) or silent -> (removed when finished)
//   skip fades it out at once.
// The Enter buttons are handled here too, so nobody gets stuck on the welcome
// screen if the rest of the JavaScript is slow or fails to load.
//
// To see it again while testing, open /?intro
export const THEME_STORAGE_KEY = "theme";
export const INTRO_STORAGE_KEY = "intro-seen";

export const BOOT_SCRIPT = `try{(function(){var d=document.documentElement,s=localStorage,t=s.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")d.dataset.theme=t;var k="${INTRO_STORAGE_KEY}",day=new Date().toDateString();if(location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;if(!/[?&]intro\\b/.test(location.search)&&(s.getItem(k)===day||/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)))return;d.dataset.intro="welcome";function go(v){if(d.dataset.intro!=="welcome")return;d.dataset.intro=v;try{s.setItem(k,day)}catch(e){}}addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-enter]");if(b)go(b.dataset.enter)});addEventListener("keydown",function(e){if(e.key==="Escape")go("skip")})})()}catch(e){}`;
