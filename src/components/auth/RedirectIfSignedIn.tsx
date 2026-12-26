import { redirect } from "next/navigation";
import { authHref, safeNextPath } from "@/lib/auth/next-path";
import { getCurrentUser, setupPage } from "@/lib/auth/session";
import { localePath } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";

// Sends signed-in users away from the login/register pages: back to the page
// they came from, or to their profile.
// Render inside <Suspense> because it reads the session cookie and the URL.
export async function RedirectIfSignedIn({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, { next }] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) return null;
  const page = setupPage(user);
  const back = safeNextPath(next);
  redirect(localePath(page ? authHref(page, back) : (back ?? "/profile"), await getLocale()));
}
