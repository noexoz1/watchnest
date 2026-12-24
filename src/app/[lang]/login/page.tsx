import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink } from "@/components/auth/AuthLink";
import { LoginForm } from "@/components/auth/LoginForm";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { PageTransition } from "@/components/motion/PageTransition";
import { getText } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  // No value in search results.
  return { title: (await getText()).logIn, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <Suspense fallback={null}>
          <RedirectIfSignedIn searchParams={searchParams} />
        </Suspense>
        <h1 className="mb-2 text-2xl font-semibold">{t.login.heading}</h1>
        <p className="mb-8 text-sm text-muted">{t.login.text}</p>
        <LoginForm />
        <p className="mt-6 text-sm text-muted">
          {t.login.newHere}{" "}
          <Suspense fallback={<span>{t.login.create}</span>}>
            <AuthLink
              href="/register"
              className="text-accent-text underline underline-offset-4 hover:text-accent-strong"
            >
              {t.login.create}
            </AuthLink>
          </Suspense>
        </p>
      </div>
    </PageTransition>
  );
}
