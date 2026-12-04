import Link from "next/link";
import { PageTransition } from "@/components/motion/PageTransition";

export default function NotFound() {
  return (
    <PageTransition>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <p className="text-sm font-medium text-accent-text">404</p>
        <h1 className="mt-2 text-3xl font-semibold">Page not found</h1>
        <p className="mt-3 text-muted">
          We couldn&apos;t find that page. It may have moved, or the title may not exist on TMDB.
        </p>
        <Link
          href="/"
          className="mt-8 rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover"
        >
          Back to home
        </Link>
      </div>
    </PageTransition>
  );
}
