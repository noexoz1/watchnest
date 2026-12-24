"use client";

import NextLink from "next/link";
import { localePath } from "@/lib/i18n/config";
import { useLocale } from "./LocaleProvider";

// Next's <Link> that stays in the current language: on a Turkish page
// href="/discover" leads to /tr/discover. Used for every link inside the site,
// so no page has to think about language prefixes.
export default function Link({ href, ...props }: React.ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const localized =
    typeof href === "string"
      ? href.startsWith("/")
        ? localePath(href, locale)
        : href
      : { ...href, pathname: href.pathname && localePath(href.pathname, locale) };
  return <NextLink href={localized} {...props} />;
}
