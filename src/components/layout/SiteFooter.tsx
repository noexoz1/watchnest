import Image from "next/image";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-zinc-400 sm:flex-row sm:items-center">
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
        <p>
          Movie and series data and images are provided by TMDB. This website uses TMDB and the TMDB
          APIs but is not endorsed, certified, or otherwise approved by TMDB.
        </p>
      </div>
    </footer>
  );
}
