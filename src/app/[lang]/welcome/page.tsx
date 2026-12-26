import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { NickForm } from "@/components/auth/NickForm";
import { authHref, safeNextPath } from "@/lib/auth/next-path";
import { getCurrentUser } from "@/lib/auth/session";
import { localePath } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).welcome.title, robots: { index: false } };
}

// The last step of signing up: the account exists, now it gets its nick.
export default async function WelcomePage({ searchParams }: PageProps<"/[lang]/welcome">) {
  const t = await getText();
  return (
    <AuthShell step={t.register.step(3)} heading={t.welcome.heading} text={t.welcome.text}>
      {/* Reads the session cookie and the URL, so it streams in. */}
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-surface" aria-hidden />}>
        <ChooseNick searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function ChooseNick({ searchParams }: Pick<PageProps<"/[lang]/welcome">, "searchParams">) {
  const [user, { next }, locale] = await Promise.all([getCurrentUser(), searchParams, getLocale()]);
  const back = safeNextPath(next);
  if (!user) redirect(localePath(authHref("/login", back), locale));
  if (user.emailStatus === "PENDING") redirect(localePath(authHref("/verify", back), locale));
  if (user.nickChosen) redirect(localePath(back ?? "/profile", locale));
  return <NickForm color={user.avatarColor} />;
}
