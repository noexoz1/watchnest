import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { AuthLink } from "@/components/auth/AuthLink";
import { TabSync } from "@/components/auth/TabSync";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { LibrarySync } from "@/components/library/LibrarySync";
import { Avatar } from "@/components/profile/Avatar";
import { getCurrentUser, setupPage } from "@/lib/auth/session";
import { getLibraryMarks, getLibraryStatuses } from "@/lib/data/library";
import { getText } from "@/lib/i18n/server";
import { getVisitorRegion } from "@/lib/region";
import { getPlatforms } from "@/lib/tmdb/platforms";
import { tmdbImage } from "@/lib/tmdb/urls";
import { PlatformsMenu } from "./PlatformsMenu";
import { SearchBox } from "./SearchBox";

export async function SiteHeader() {
  const t = await getText();
  return (
    <header className="relative z-40 border-b border-line bg-background/80 backdrop-blur">
      {/* One row on large screens. Below that: logo and account on the first row,
          Discover, Platforms and search on the second. */}
      <nav
        aria-label={t.site.nav}
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-3 sm:gap-x-4 px-4 py-3"
      >
        <Link href="/" lang="en" className="font-display text-[1.75rem] leading-none tracking-wide sm:text-3xl">
          Watch<span className="text-accent-text">Nest</span>
        </Link>
        <div className="order-last flex w-full items-center gap-1 lg:order-none lg:w-auto lg:flex-1">
          <Link href="/discover" className="rounded-md px-3 py-2 text-sm hover:bg-surface-2">
            {t.nav.discover}
          </Link>
          <Suspense
            fallback={
              <Link href="/platforms" className="rounded-md px-3 py-2 text-sm hover:bg-surface-2">
                {t.header.platforms}
              </Link>
            }
          >
            <Platforms />
          </Suspense>
          <div className="ml-2 min-w-0 flex-1 lg:ml-auto lg:max-w-sm">
            <SearchBox />
          </div>
        </div>
        <div className="ml-auto flex items-center sm:gap-1 lg:ml-0">
          <LanguageSwitch />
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

// The services of the visitor's country, with logos from TMDB. Until they
// arrive, the fallback above is a plain link to the platforms page.
async function Platforms() {
  const platforms = await getPlatforms((await getVisitorRegion()).region);
  return (
    <PlatformsMenu
      platforms={platforms.map((p) => ({ slug: p.slug, name: p.name, logo: tmdbImage(p.logoPath, "w92") }))}
    />
  );
}

const NONE = {};

async function UserMenu() {
  const [user, t] = await Promise.all([getCurrentUser(), getText()]);

  if (!user) {
    return (
      // Tight on phones, so logo and buttons fit on one line down to 360 px.
      <div className="flex items-center gap-1 text-sm sm:gap-2">
        <TabSync account="" />
        <LibrarySync signedIn={false} items={NONE} marks={NONE} />
        <AuthLink href="/login" className="rounded-md px-1.5 sm:px-3 py-2 hover:bg-surface-2">
          {t.logIn}
        </AuthLink>
        <AuthLink
          href="/register"
          className="rounded-md bg-accent px-2.5 sm:px-3 py-2 font-medium text-on-accent hover:bg-accent-hover"
        >
          {t.nav.signUp}
        </AuthLink>
      </div>
    );
  }

  const setup = setupPage(user);
  // The user's list, ratings and likes, shown on poster cards everywhere (see LibrarySync).
  const [items, marks] = await Promise.all([getLibraryStatuses(user.id), getLibraryMarks(user.id)]);

  return (
    <div className="flex items-center gap-2 text-sm">
      <TabSync account={`${user.id}${setup ?? ""}`} />
      <LibrarySync signedIn items={items} marks={marks} />
      {/* No room on phones; there the profile page links to it. */}
      <Link href="/lists" className="hidden rounded-md px-3 py-2 hover:bg-surface-2 sm:block">
        {t.myLists}
      </Link>
      {!setup ? (
        <Link href="/profile" className="flex items-center gap-2 rounded-md p-1.5 hover:bg-surface-2 sm:pr-3">
          <Avatar name={user.username} color={user.avatarColor} photo={user.photo} size="sm" />
          {/* Phones show only the avatar; the name stays for screen readers. */}
          <span className="sr-only sm:not-sr-only sm:max-w-[9rem] sm:truncate">{user.username}</span>
        </Link>
      ) : (
        <Link href={setup} className="rounded-md bg-accent px-3 py-2 font-medium text-on-accent hover:bg-accent-hover">
          {setup === "/verify" ? t.nav.verifyEmail : t.nav.chooseNick}
        </Link>
      )}
      <form action={logout}>
        <button
          type="submit"
          className="rounded-md border border-line-strong px-3 py-2 hover:bg-surface-2"
        >
          {t.nav.logOut}
        </button>
      </form>
    </div>
  );
}
