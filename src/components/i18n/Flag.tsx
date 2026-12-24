import type { Locale } from "@/lib/i18n/config";

// Small flags for the language menu, drawn as SVG because Windows doesn't show
// flag emoji. Decorative: the language is always written next to them.
export function Flag({ locale }: { locale: Locale }) {
  return (
    <svg
      aria-hidden
      viewBox={locale === "tr" ? "0 0 30 20" : "0 0 60 30"}
      preserveAspectRatio="xMidYMid slice"
      width="21"
      height="14"
      className="shrink-0 rounded-[3px]"
    >
      {locale === "tr" ? (
        <>
          <path fill="#e30a17" d="M0 0h30v20H0z" />
          <circle cx="10" cy="10" r="5" fill="#fff" />
          <circle cx="11.25" cy="10" r="4" fill="#e30a17" />
          <polygon fill="#fff" points="13.92,10.00 15.65,10.56 15.65,12.38 16.72,10.91 18.44,11.47 17.38,10.00 18.44,8.53 16.72,9.09 15.65,7.62 15.65,9.44" />
        </>
      ) : (
        <>
          <path fill="#012169" d="M0 0h60v30H0z" />
          <path stroke="#fff" strokeWidth="6" d="m0 0 60 30M60 0 0 30" />
          <path stroke="#c8102e" strokeWidth="2.5" d="m0 0 60 30M60 0 0 30" />
          <path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" />
          <path stroke="#c8102e" strokeWidth="6" d="M30 0v30M0 15h60" />
        </>
      )}
    </svg>
  );
}
