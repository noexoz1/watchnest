import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink } from "@/components/auth/AuthLink";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { PageTransition } from "@/components/motion/PageTransition";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false },
};

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-sm px-4 py-16">
        <Suspense fallback={null}>
          <RedirectIfSignedIn searchParams={searchParams} />
        </Suspense>
        <h1 className="mb-2 text-2xl font-semibold">Create your account</h1>
        <p className="mb-8 text-sm text-muted">
          Keep track of what you want to watch and what you&apos;ve seen.
        </p>
        <RegisterForm />
        <p className="mt-6 text-sm text-muted">
          Already have an account?{" "}
          <Suspense fallback={<span>Log in</span>}>
            <AuthLink
              href="/login"
              className="text-accent-text underline underline-offset-4 hover:text-accent-strong"
            >
              Log in
            </AuthLink>
          </Suspense>
        </p>
      </div>
    </PageTransition>
  );
}
