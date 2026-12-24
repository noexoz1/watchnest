import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { AuthLink } from "@/components/auth/AuthLink";
import { LibrarySync } from "@/components/library/LibrarySync";
import { Avatar } from "@/components/profile/Avatar";
import { getCurrentUser, isAdmin } from "@/lib/auth/session";
import { getLibraryStatuses } from "@/lib/data/library";
import { shownName } from "@/lib/profile";
import { getPlatforms } from "@/lib/tmdb/platforms";
import { tmdbImage } from "@/lib/tmdb/urls";
import { PlatformsMenu } from "./PlatformsMenu";
import { SearchBox } from "./SearchBox";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="relative z-40 border-b border-line bg-background/80 backdrop-blur">
      {/* One row on large screens. Below that: logo and account on the first row,
          Discover, Platforms and search on the second. */}
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3"
      >
        <Link href="/" className="font-display text-3xl leading-none tracking-wide">
          Watch<span className="text-accent-text">Nest</span>
        </Link>
        <div className="order-last flex w-full items-center gap-1 lg:order-none lg:w-auto lg:flex-1">
          <Link href="/discover" className="rounded-md px-3 py-2 text-sm hover:bg-surface-2">
            Discover
          </Link>
          <Suspense
            fallback={
              <Link href="/platforms" className="rounded-md px-3 py-2 text-sm hover:bg-surface-2">
                Platforms
              </Link>
            }
          >
            <Platforms />
          </Suspense>
          <div className="ml-2 min-w-0 flex-1 lg:ml-auto lg:max-w-sm">
            <SearchBox />
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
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

// The platform list and logos come from TMDB (cached for weeks). Until they
// arrive, the fallback above is a plain link to the platforms page.
async function Platforms() {
  const platforms = await getPlatforms();
  return (
    <PlatformsMenu
      platforms={platforms.map((p) => ({ slug: p.slug, name: p.name, logo: tmdbImage(p.logoPath, "w92") }))}
    />
  );
}

const NO_ITEMS = {};

async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <LibrarySync signedIn={false} items={NO_ITEMS} />
        <AuthLink href="/login" className="rounded-md px-3 py-2 hover:bg-surface-2">
          Log in
        </AuthLink>
        <AuthLink
          href="/register"
          className="rounded-md bg-accent px-3 py-2 font-medium text-on-accent hover:bg-accent-hover"
        >
          Sign up
        </AuthLink>
      </div>
    );
  }

  // The user's list, for the quick-add buttons on poster cards (see LibrarySync).
  const items = await getLibraryStatuses(user.id);

  return (
    <div className="flex items-center gap-2 text-sm">
      <LibrarySync signedIn items={items} />
      {/* Only admins see this link; the page and its actions check the role again on the server. */}
      {isAdmin(user) && (
        <Link href="/admin" className="rounded-md px-3 py-2 hover:bg-surface-2">
          Admin
        </Link>
      )}
      {/* No room on phones; there the profile page links to it. */}
      <Link href="/lists" className="hidden rounded-md px-3 py-2 hover:bg-surface-2 sm:block">
        My lists
      </Link>
      <Link href="/profile" className="flex items-center gap-2 rounded-md p-1.5 hover:bg-surface-2 sm:pr-3">
        <Avatar name={shownName(user)} color={user.avatarColor} size="sm" />
        {/* Phones show only the avatar; the name stays for screen readers. */}
        <span className="sr-only sm:not-sr-only sm:max-w-[9rem] sm:truncate">{shownName(user)}</span>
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
