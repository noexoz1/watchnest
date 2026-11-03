import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "My profile",
  robots: { index: false },
};

export default function ProfilePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <Suspense fallback={<p className="text-zinc-400">Loading your profile…</p>}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  // Redirects to /login when there is no valid session.
  const user = await requireUser();

  return (
    <>
      <h1 className="text-3xl font-semibold">Hi, {user.username}</h1>
      <p className="mt-2 text-zinc-400">
        Your watchlist and reviews will appear here.
      </p>
    </>
  );
}
