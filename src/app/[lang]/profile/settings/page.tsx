import type { Metadata } from "next";
import Link from "@/components/i18n/Link";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { requireUser } from "@/lib/auth/session";
import { getText } from "@/lib/i18n/server";
import { avatarColor } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getText()).profile.edit, robots: { index: false } };
}

export default async function ProfileSettingsPage() {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-xl px-4 py-12">
        <Link href="/profile" className="text-sm text-muted underline-offset-2 hover:text-foreground hover:underline">
          {t.profile.back}
        </Link>
        <h1 className="mb-8 mt-2 font-display text-5xl tracking-wide">{t.profile.edit}</h1>
        {/* Reads the session cookie, so it streams in. */}
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" aria-hidden />}>
          <Settings />
        </Suspense>
      </div>
    </PageTransition>
  );
}

async function Settings() {
  const user = await requireUser("/profile/settings");
  return (
    <ProfileForm
      username={user.username}
      displayName={user.displayName}
      color={avatarColor(user.avatarColor)}
      photo={user.photo}
    />
  );
}
