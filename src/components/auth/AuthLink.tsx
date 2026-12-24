"use client";

import Link from "@/components/i18n/Link";
import { usePathname, useSearchParams } from "next/navigation";
import { authHref } from "@/lib/auth/next-path";
import { stripLocale } from "@/lib/i18n/config";

// A link to the login or sign-up page that brings the visitor back to the
// page they are on now. On the login and sign-up pages themselves it passes
// the existing "?next=" along, so switching between the two doesn't lose it.
// Reads the URL, so render it inside <Suspense>.
export function AuthLink({
  href,
  className,
  children,
}: {
  href: "/login" | "/register";
  className?: string;
  children: React.ReactNode;
}) {
  // Without the language: it is added back after logging in, in case it was switched on the way.
  const pathname = stripLocale(usePathname());
  const params = useSearchParams();
  const onAuthPage = pathname === "/login" || pathname === "/register";
  const query = params.toString();
  const from = onAuthPage ? params.get("next") : pathname + (query ? `?${query}` : "");

  return (
    <Link href={authHref(href, from)} className={className}>
      {children}
    </Link>
  );
}
