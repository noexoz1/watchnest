import Link from "next/link";

export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-24">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
        Every movie and series you want to watch, <span className="text-amber-400">in one place.</span>
      </h1>
      <p className="mt-6 max-w-xl text-lg text-zinc-400">
        Search millions of titles, build your watchlist, and rate what you&apos;ve seen.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="rounded-md bg-amber-400 px-5 py-3 font-medium text-zinc-950 hover:bg-amber-300"
        >
          Get started
        </Link>
        <Link href="/login" className="rounded-md border border-zinc-700 px-5 py-3 hover:bg-zinc-800">
          I already have an account
        </Link>
      </div>
    </section>
  );
}
