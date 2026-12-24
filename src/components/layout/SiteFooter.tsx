import Image from "next/image";
import { getText } from "@/lib/i18n/server";

export async function SiteFooter() {
  const t = await getText();
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center">
        {/* Logo and notice required by the TMDB API terms of use. */}
        <a href="https://www.themoviedb.org/" rel="noopener" className="shrink-0">
          <Image
            src="/tmdb-logo.svg"
            alt="The Movie Database (TMDB)"
            width={120}
            height={16}
            unoptimized // SVG, already tiny; Next's optimizer is for raster images
          />
        </a>
        <p>{t.site.footer}</p>
      </div>
    </footer>
  );
}
