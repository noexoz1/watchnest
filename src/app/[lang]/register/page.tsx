import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink } from "@/components/auth/AuthLink";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { PageTransition } from "@/components/motion/PageTransition";
import { getText } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).nav.signUp, robots: { index: false } };
}

export default async function RegisterPage({ searchParams }: PageProps<"/[lang]/register">) {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <Suspense fallback={null}>
          <RedirectIfSignedIn searchParams={searchParams} />
        </Suspense>
        <h1 className="mb-2 text-2xl font-semibold">{t.register.heading}</h1>
        <p className="mb-8 text-sm text-muted">
          {t.register.text}
        </p>
        <RegisterForm />
        <p className="mt-6 text-sm text-muted">
          {t.register.haveAccount}{" "}
          <Suspense fallback={<span>{t.logIn}</span>}>
            <AuthLink
              href="/login"
              className="text-accent-text underline underline-offset-4 hover:text-accent-strong"
            >
              {t.logIn}
            </AuthLink>
          </Suspense>
        </p>
      </div>
    </PageTransition>
  );
}
