import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false }, // no value in search results
};

export default function LoginPage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
        <h1 className="mb-2 text-2xl font-semibold">Welcome back</h1>
        <p className="mb-8 text-sm text-muted">Log in to see your watchlist.</p>
        <LoginForm />
        <p className="mt-6 text-sm text-muted">
          New to WatchNest?{" "}
          <Link href="/register" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
            Create an account
          </Link>
        </p>
      </div>
    </PageTransition>
  );
}
