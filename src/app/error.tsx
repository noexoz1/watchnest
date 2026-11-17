"use client";

// Shown when something fails while rendering a page, e.g. TMDB is unreachable.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">Something went wrong</h1>
      <p className="mt-3 text-zinc-400">
        We couldn&apos;t load this page right now. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 rounded-md bg-amber-400 px-5 py-3 font-medium text-zinc-950 hover:bg-amber-300"
      >
        Try again
      </button>
    </div>
  );
}
