import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink } from "@/components/auth/AuthLink";
import { LoginForm } from "@/components/auth/LoginForm";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false }, // no value in search results
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <Suspense fallback={null}>
          <RedirectIfSignedIn searchParams={searchParams} />
        </Suspense>
        <h1 className="mb-2 text-2xl font-semibold">Welcome back</h1>
        <p className="mb-8 text-sm text-muted">Log in to see your watchlist.</p>
        <LoginForm />
        <p className="mt-6 text-sm text-muted">
          New to WatchNest?{" "}
          <Suspense fallback={<span>Create an account</span>}>
            <AuthLink
              href="/register"
              className="text-accent-text underline underline-offset-4 hover:text-accent-strong"
            >
              Create an account
            </AuthLink>
          </Suspense>
        </p>
      </div>
    </PageTransition>
  );
}
