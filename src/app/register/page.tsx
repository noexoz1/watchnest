import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Sign up",
  robots: { index: false },
};

export default function RegisterPage() {
  return (
    <div className="mx-auto w-full max-w-sm px-4 py-16">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <h1 className="mb-2 text-2xl font-semibold">Create your account</h1>
      <p className="mb-8 text-sm text-zinc-400">
        Keep track of what you want to watch and what you&apos;ve seen.
      </p>
      <RegisterForm />
      <p className="mt-6 text-sm text-zinc-400">
        Already have an account?{" "}
        <Link href="/login" className="text-amber-400 underline underline-offset-4 hover:text-amber-300">
          Log in
        </Link>
      </p>
    </div>
  );
}
