"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { authHref } from "@/lib/auth/next-path";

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
  const pathname = usePathname();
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
