export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-800">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-zinc-400">
        {/* Attribution required by the TMDB API terms of use. */}
        <p>
          Movie and series data and images are provided by{" "}
          <a
            href="https://www.themoviedb.org/"
            className="text-zinc-200 underline-offset-4 hover:underline"
            rel="noopener"
          >
            TMDB
          </a>
          . This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </div>
    </footer>
  );
}
