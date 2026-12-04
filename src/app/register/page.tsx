import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false },
};

export default function RegisterPage() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <Suspense fallback={null}>
          <RedirectIfSignedIn />
        </Suspense>
        <h1 className="mb-2 text-2xl font-semibold">Create your account</h1>
        <p className="mb-8 text-sm text-muted">
          Keep track of what you want to watch and what you&apos;ve seen.
        </p>
        <RegisterForm />
        <p className="mt-6 text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-accent-text underline underline-offset-4 hover:text-accent-strong">
            Log in
          </Link>
        </p>
      </div>
    </PageTransition>
  );
}
