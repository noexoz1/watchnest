import type { Metadata } from "next";
import { Bebas_Neue, Geist, Geist_Mono } from "next/font/google";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { HoverPreview } from "@/components/media/HoverPreview";
import { TiltLayer } from "@/components/media/TiltLayer";
import { BOOT_SCRIPT } from "@/lib/boot-script";
import { LOCALES } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/site";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Condensed poster-style display face for the logo, hero and section titles.
const bebasNeue = Bebas_Neue({
  variable: "--font-bebas",
  weight: "400",
  subsets: ["latin"],
});

// Every page is prerendered in both languages.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getText();
  return {
    // Base for absolute canonical and Open Graph URLs.
    metadataBase: new URL(SITE_URL),
    title: { default: site.title, template: "%s | WatchNest" },
    description: site.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${bebasNeue.variable} h-full antialiased`}
      // BOOT_SCRIPT sets data-intro before React hydrates; that difference is expected.
      suppressHydrationWarning
    >
      <head>
        {/* Runs before the first paint: decides whether to show the welcome screen. */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <LocaleProvider locale={locale}>
        {/* First stop for keyboard users: jump past the header straight to the page content. */}
        <a
          href="#main"
          className="sr-only rounded-md bg-accent px-4 py-2 font-medium text-on-accent focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
        >
          {t.site.skip}
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
        <SiteFooter />
        {/* Poster tilt and hover preview for every card on every page (one listener each). */}
        <TiltLayer />
        <HoverPreview />
        </LocaleProvider>
      </body>
    </html>
  );
}
