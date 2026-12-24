"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { safeNextPath } from "@/lib/auth/next-path";
import { hashPassword, needsRehash, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession } from "@/lib/auth/session";
import { localePath } from "@/lib/i18n/config";
import { requestLocale, requestText } from "@/lib/i18n/request";
import { clearHits, clientIp, LIMITS, recordHit, retryAfterMinutes } from "@/lib/security/rate-limit";
import { loginSchema, registerSchema, type AuthFormState } from "@/lib/validation/auth";

// Used when the email is unknown, so a failed login takes the same time
// whether or not the account exists (prevents finding valid emails by timing).
const DUMMY_HASH = hashPassword("not-a-real-password");

export async function register(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const t = await requestText();
  const parsed = registerSchema(t).safeParse(Object.fromEntries(formData));
  const values = {
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { username, email, password } = parsed.data;

  const ip = await clientIp();
  const registerKey = `register:ip:${ip}`;
  const takenKey = `register:taken:${ip}`;
  const wait = await retryAfterMinutes(registerKey, LIMITS.registerPerIp);
  if (wait > 0) {
    return { message: t.messages.tooManyAccounts(wait), values };
  }
  // Checked before looking the account up, so once the limit is reached the
  // form stops revealing which emails are registered.
  const takenWait = await retryAfterMinutes(takenKey, LIMITS.registerTakenPerIp);
  if (takenWait > 0) {
    return { message: t.messages.tooManySignUps(takenWait), values };
  }

  const existing = await db.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true, username: true },
  });
  if (existing) {
    await recordHit(takenKey);
    return {
      fieldErrors:
        existing.email === email
          ? { email: [t.messages.emailTaken] }
          : { username: [t.messages.usernameTaken] },
      values,
    };
  }

  const user = await db.user.create({
    data: { username, email, passwordHash: await hashPassword(password) },
  });
  await recordHit(registerKey);
  await createSession(user.id);
  redirect(localePath(safeNextPath(formData.get("next")) ?? "/profile", await requestLocale()));
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const t = await requestText();
  const parsed = loginSchema(t).safeParse(Object.fromEntries(formData));
  const values = { email: String(formData.get("email") ?? "") };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { email, password } = parsed.data;

  // Checked before the password, so a locked-out attacker learns nothing new.
  const emailKey = `login:email:${email}`;
  const ipKey = `login:ip:${await clientIp()}`;
  const wait = Math.max(
    await retryAfterMinutes(emailKey, LIMITS.loginPerEmail),
    await retryAfterMinutes(ipKey, LIMITS.loginPerIp),
  );
  if (wait > 0) {
    return { message: t.messages.tooManyLogins(wait), values };
  }

  const user = await db.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await DUMMY_HASH));
  if (!user || !valid) {
    await recordHit(emailKey);
    await recordHit(ipKey);
    // Same message for both cases so attackers can't tell which part was wrong.
    return { message: t.messages.invalidLogin, values };
  }

  // Hashes made before the cost was raised are upgraded now, while the
  // plain password is available; nobody has to reset their password.
  if (needsRehash(user.passwordHash)) {
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  }
  await clearHits(emailKey);
  await createSession(user.id);
  redirect(localePath(safeNextPath(formData.get("next")) ?? "/profile", await requestLocale()));
}

export async function logout() {
  await deleteSession();
  redirect(localePath("/", await requestLocale()));
}
