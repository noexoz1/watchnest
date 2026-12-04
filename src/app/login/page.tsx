import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false }, // no value in search results
};

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <h1 className="mb-2 text-2xl font-semibold">Welcome back</h1>
      <p className="mb-8 text-sm text-zinc-400">Log in to see your watchlist.</p>
      <LoginForm />
      <p className="mt-6 text-sm text-zinc-400">
        New to WatchNest?{" "}
        <Link href="/register" className="text-amber-400 underline underline-offset-4 hover:text-amber-300">
          Create an account
        </Link>
      </p>
    </div>
  );
}
