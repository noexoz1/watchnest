"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { requestText } from "@/lib/i18n/request";
import { checkNickFor, isTakenError } from "@/lib/nick";
import { newPhotoId, toProfilePhoto } from "@/lib/profile-photo";
import { LIMITS, recordHit, retryAfterMinutes } from "@/lib/security/rate-limit";
import { profileSchema, type PhotoState, type ProfileFormState } from "@/lib/validation/profile";

// Saves the signed-in user's nick and avatar colour. The user id comes
// from the session, never from the form, so nobody can edit someone else's profile.
export async function updateProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireUser("/profile/settings");
  const t = await requestText();
  const parsed = profileSchema(t).safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const data: { avatarColor: string; username?: string } = { avatarColor: parsed.data.avatarColor };
  const limitKey = `nick:${user.id}`;
  if (formData.get("nick") !== user.username) {
    const check = await checkNickFor(user.id, formData.get("nick"), t);
    if (!check.ok) return { fieldErrors: { nick: [check.message] } };
    const wait = await retryAfterMinutes(limitKey, LIMITS.nickPerUser);
    if (wait > 0) return { fieldErrors: { nick: [t.messages.tooManyNicks(Math.ceil(wait / 60))] } };
    data.username = check.nick;
  }

  try {
    await db.user.update({ where: { id: user.id }, data });
  } catch (error) {
    // Someone else took the nick a moment after the check.
    if (isTakenError(error)) return { fieldErrors: { nick: [t.messages.usernameTaken] } };
    throw error;
  }
  if (data.username) await recordHit(limitKey);
  // The header, profile and reviews show the new nick and colour straight away.
  refresh();
  return { ok: true, message: t.messages.profileSaved };
}

// Saves a new profile photo for the signed-in user, replacing the old one. The
// browser sends a cropped square, but nothing about it is trusted: the server
// checks the file and draws its own copy from it.
export async function updateProfilePhoto(formData: FormData): Promise<PhotoState> {
  const user = await requireUser("/profile/settings");
  const t = await requestText();

  const limitKey = `photo:${user.id}`;
  const wait = await retryAfterMinutes(limitKey, LIMITS.photoPerUser);
  if (wait > 0) return { ok: false, message: t.messages.tooManyPhotos(wait) };
  await recordHit(limitKey);

  const data = await toProfilePhoto(formData.get("photo"));
  if (!data) return { ok: false, message: t.messages.photoInvalid };

  const id = newPhotoId();
  await db.profilePhoto.upsert({
    where: { userId: user.id },
    create: { id, userId: user.id, data },
    update: { id, data, createdAt: new Date() },
  });
  refresh();
  return { ok: true, message: t.messages.photoSaved };
}

export async function removeProfilePhoto(): Promise<PhotoState> {
  const user = await requireUser("/profile/settings");
  const t = await requestText();
  await db.profilePhoto.deleteMany({ where: { userId: user.id } });
  refresh();
  return { ok: true, message: t.messages.photoRemoved };
}
