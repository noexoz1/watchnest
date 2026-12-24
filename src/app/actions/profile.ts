"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { requestText } from "@/lib/i18n/request";
import { profileSchema, type ProfileFormState } from "@/lib/validation/profile";

// Saves the signed-in user's display name and avatar colour. The user id comes
// from the session, never from the form, so nobody can edit someone else's profile.
export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/profile/settings");
  const t = await requestText();
  const parsed = profileSchema(t).safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  await db.user.update({
    where: { id: user.id },
    data: { displayName: parsed.data.displayName, avatarColor: parsed.data.avatarColor },
  });
  // The header, profile and reviews show the new name and colour straight away.
  refresh();
  return { ok: true, message: t.messages.profileSaved };
}
