import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { SearchBox } from "./SearchBox";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-background/80 backdrop-blur">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3"
      >
        <Link href="/" className="font-display text-3xl leading-none tracking-wide">
          Watch<span className="text-accent-text">Nest</span>
        </Link>
        {/* Full-width second row on phones, inline between logo and menu on larger screens. */}
        <div className="order-last w-full sm:order-none sm:w-auto sm:max-w-md sm:flex-1">
          <SearchBox />
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {/* The user menu reads the session cookie, so it streams in separately
              and the rest of the page can load instantly. */}
          <Suspense fallback={<div className="h-9 w-40" aria-hidden />}>
            <UserMenu />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <Link href="/login" className="rounded-md px-3 py-2 hover:bg-surface-2">
          Log in
        </Link>
        <Link
          href="/register"
          className="rounded-md bg-accent px-3 py-2 font-medium text-on-accent hover:bg-accent-hover"
        >
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <Link href="/profile" className="rounded-md px-3 py-2 hover:bg-surface-2">
        {user.username}
      </Link>
      <form action={logout}>
        <button
          type="submit"
          className="rounded-md border border-line-strong px-3 py-2 hover:bg-surface-2"
        >
          Log out
        </button>
      </form>
    </div>
  );
}
