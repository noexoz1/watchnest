"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { authHref, safeNextPath } from "@/lib/auth/next-path";
import { canReceiveMail } from "@/lib/auth/mail-domain";
import { getCodeState, sendCode, verifyCode } from "@/lib/auth/email-code";
import { hashPassword, needsRehash, verifyPassword } from "@/lib/auth/password";
import { createSession, deleteSession, getCurrentUser } from "@/lib/auth/session";
import { localePath } from "@/lib/i18n/config";
import { requestLocale, requestText } from "@/lib/i18n/request";
import { checkNickFor, isTakenError, placeholderNick } from "@/lib/nick";
import { clearHits, clientIp, LIMITS, recordHit, retryAfterMinutes } from "@/lib/security/rate-limit";
import {
  emailSchema,
  loginSchema,
  registerSchema,
  type AuthFormState,
  type NickFormState,
  type VerifyFormState,
} from "@/lib/validation/auth";

// Used when the email is unknown, so a failed login takes the same time
// whether or not the account exists (prevents finding valid emails by timing).
const DUMMY_HASH = hashPassword("not-a-real-password");

export async function register(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const t = await requestText();
  const parsed = registerSchema(t).safeParse(Object.fromEntries(formData));
  const values = { email: String(formData.get("email") ?? "") };
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { email, password } = parsed.data;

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

  if (await isEmailTaken(email)) {
    await recordHit(takenKey);
    return { fieldErrors: { email: [t.messages.emailTaken] }, values };
  }
  if (!(await canReceiveMail(email))) {
    await recordHit(takenKey); // so the form can't be used for endless lookups
    return { fieldErrors: { email: [t.messages.emailDomain(email.split("@")[1])] }, values };
  }

  // The account starts with a random placeholder; the nick is chosen on the next page.
  const user = await db.user.create({
    data: { username: placeholderNick(), nickChosen: false, email, emailStatus: "PENDING", passwordHash: await hashPassword(password) },
  });
  await recordHit(registerKey);
  await createSession(user.id);
  // If sending fails, the next page says so and offers to try again.
  await sendCode(user, t);
  redirect(localePath(authHref("/verify", safeNextPath(formData.get("next"))), await requestLocale()));
}

// Whether an address belongs to an account. A sign-up that was never finished
// doesn't count and is removed: otherwise anyone could block someone else's
// address by typing it in. It has no nick yet, so there is nothing in it to lose.
async function isEmailTaken(email: string) {
  await db.user.deleteMany({ where: { email, emailStatus: "PENDING", nickChosen: false } });
  return (await db.user.count({ where: { email } })) > 0;
}

// The signed-in user if they still have to enter a code; anyone else has no
// business on /verify and is sent on.
async function pendingUser(next: string | null = null) {
  const user = await getCurrentUser();
  const locale = await requestLocale();
  if (!user) redirect(localePath(authHref("/login", next), locale));
  if (user.emailStatus !== "PENDING") redirect(localePath(user.nickChosen ? (next ?? "/profile") : authHref("/welcome", next), locale));
  return user;
}

export async function verifyEmail(_prev: VerifyFormState, formData: FormData): Promise<VerifyFormState> {
  const next = safeNextPath(formData.get("next"));
  const user = await pendingUser(next);
  const t = await requestText();
  // People may paste "123 456".
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, message: t.messages.codeFormat };

  const result = await verifyCode(user, code);
  if (result !== "ok") return { ok: false, message: result === "wrong" ? t.messages.codeWrong : t.messages.codeExpired };
  refresh(); // the header shows which step comes next
  redirect(localePath(user.nickChosen ? (next ?? "/profile") : authHref("/welcome", next), await requestLocale()));
}

export async function resendCode(): Promise<VerifyFormState> {
  const user = await pendingUser();
  const t = await requestText();
  const result = await sendCode(user, t);
  refresh();
  return result.ok ? { ok: true, message: t.messages.codeSent } : result;
}

/** For a typing mistake in the address. Only possible until it has been verified. */
export async function changeEmail(_prev: VerifyFormState, formData: FormData): Promise<VerifyFormState> {
  const user = await pendingUser();
  const t = await requestText();
  const parsed = emailSchema(t).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { email } = parsed.data;
  if (email === user.email) return { ok: false, message: t.messages.sameEmail };

  // The same limit as at sign-up, against testing which addresses have an account.
  const takenKey = `register:taken:${await clientIp()}`;
  const wait = await retryAfterMinutes(takenKey, LIMITS.registerTakenPerIp);
  if (wait > 0) return { ok: false, message: t.messages.tooManySignUps(wait) };
  if (await isEmailTaken(email)) {
    await recordHit(takenKey);
    return { ok: false, message: t.messages.emailTaken };
  }
  if (!(await canReceiveMail(email))) {
    await recordHit(takenKey);
    return { ok: false, message: t.messages.emailDomain(email.split("@")[1]) };
  }
  try {
    await db.user.update({ where: { id: user.id, emailStatus: "PENDING" }, data: { email } });
  } catch (error) {
    if (isTakenError(error)) return { ok: false, message: t.messages.emailTaken };
    throw error;
  }
  const result = await sendCode({ id: user.id, email }, t);
  refresh();
  return result.ok ? { ok: true, message: t.messages.codeSent } : result;
}

/** Called while someone types a nick, to show at once whether they can have it. */
export async function checkNick(value: string): Promise<{ ok: boolean; message: string }> {
  const user = await getCurrentUser();
  const t = await requestText();
  if (!user) return { ok: false, message: t.messages.invalid };
  const check = await checkNickFor(user.id, value, t);
  return check.ok ? { ok: true, message: t.messages.nickFree } : check;
}

/** The last step of signing up. Later changes go through updateProfile, which limits how often. */
export async function chooseNick(_prev: NickFormState, formData: FormData): Promise<NickFormState> {
  const user = await getCurrentUser();
  const [t, locale] = await Promise.all([requestText(), requestLocale()]);
  if (!user) redirect(localePath("/login", locale));
  if (user.emailStatus === "PENDING") redirect(localePath("/verify", locale));

  if (!user.nickChosen) {
    const typed = String(formData.get("nick") ?? "");
    const check = await checkNickFor(user.id, typed, t);
    if (!check.ok) return { message: check.message, nick: typed };
    try {
      await db.user.update({ where: { id: user.id }, data: { username: check.nick, nickChosen: true } });
    } catch (error) {
      // Someone else took it a moment after the check.
      if (isTakenError(error)) return { message: t.messages.usernameTaken, nick: typed };
      throw error;
    }
    refresh(); // the header shows the new nick
  }
  redirect(localePath(safeNextPath(formData.get("next")) ?? "/profile", locale));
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
  // Accounts from before emails were checked are asked for a code now. Only once
  // the mail is really on its way, so a mail problem can't lock anyone out.
  let pending = user.emailStatus === "PENDING";
  if (user.emailStatus === "OLD" && (await sendCode(user, t)).ok) {
    await db.user.update({ where: { id: user.id }, data: { emailStatus: "PENDING" } });
    pending = true;
  } else if (pending && !(await getCodeState(user)).sent) {
    await sendCode(user, t);
  }
  await createSession(user.id);
  const next = safeNextPath(formData.get("next"));
  redirect(localePath(pending ? authHref("/verify", next) : (next ?? "/profile"), await requestLocale()));
}

export async function logout() {
  await deleteSession();
  redirect(localePath("/", await requestLocale()));
}
