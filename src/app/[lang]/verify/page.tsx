import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyForm } from "@/components/auth/VerifyForm";
import { getCodeState } from "@/lib/auth/email-code";
import { authHref, safeNextPath } from "@/lib/auth/next-path";
import { getCurrentUser } from "@/lib/auth/session";
import { localePath } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).verify.title, robots: { index: false } };
}

// Enter the code from the email: the second step of signing up. People with an
// older account come here once, when they next log in.
export default async function VerifyPage({ searchParams }: PageProps<"/[lang]/verify">) {
  const t = await getText();
  return (
    <AuthShell
      step={
        <Suspense fallback={<span>&nbsp;</span>}>
          <Step />
        </Suspense>
      }
      heading={t.verify.heading}
      text={t.verify.text}
    >
      {/* Reads the session cookie and the URL, so it streams in. */}
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-surface" aria-hidden />}>
        <EnterCode searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

/** "Step 2 of 3", only for people who are signing up. */
async function Step() {
  const [user, t] = await Promise.all([getCurrentUser(), getText()]);
  return user && !user.nickChosen ? t.register.step(2) : null;
}

async function EnterCode({ searchParams }: Pick<PageProps<"/[lang]/verify">, "searchParams">) {
  const [user, { next }, locale] = await Promise.all([getCurrentUser(), searchParams, getLocale()]);
  const back = safeNextPath(next);
  if (!user) redirect(localePath(authHref("/login", back), locale));
  if (user.emailStatus !== "PENDING") {
    redirect(localePath(user.nickChosen ? (back ?? "/profile") : authHref("/welcome", back), locale));
  }
  const { sent, wait } = await getCodeState(user);
  return <VerifyForm email={user.email} sent={sent} wait={wait} />;
}
