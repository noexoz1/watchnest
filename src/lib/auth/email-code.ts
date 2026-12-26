import "server-only";

import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { db } from "@/lib/db";
import type { Text } from "@/lib/i18n/text";
import { sendMail } from "@/lib/mail";
import { clientIp, LIMITS, recordHit, retryAfterMinutes } from "@/lib/security/rate-limit";

// Six-digit codes that prove an email address belongs to the person signing up.
// A code is short, so what keeps it safe is that it dies quickly: after 15
// minutes, after 5 wrong tries, or as soon as a new one is sent.

const LIFETIME_MS = 15 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashCode = (userId: string, code: string) => createHash("sha256").update(`${userId}:${code}`).digest("hex");

export type SendResult = { ok: true } | { ok: false; message: string };

/** Emails a new code. The old one stops working. */
export async function sendCode(user: { id: string; email: string }, t: Text): Promise<SendResult> {
  const last = await db.emailCode.findUnique({ where: { userId: user.id } });
  if (last?.email === user.email && last.createdAt.getTime() + COOLDOWN_MS > Date.now()) {
    return { ok: false, message: t.messages.codeJustSent };
  }

  const emailKey = `code:email:${user.email}`;
  const ipKey = `code:ip:${await clientIp()}`;
  const wait = Math.max(
    await retryAfterMinutes(emailKey, LIMITS.codePerEmail),
    await retryAfterMinutes(ipKey, LIMITS.codePerIp),
    await retryAfterMinutes("code:all", LIMITS.codeTotal),
  );
  if (wait > 0) return { ok: false, message: t.messages.tooManyCodes(wait) };
  for (const key of [emailKey, ipKey, "code:all"]) await recordHit(key);

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const row = {
    email: user.email,
    codeHash: hashCode(user.id, code),
    attempts: 0,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + LIFETIME_MS),
  };
  await db.emailCode.upsert({ where: { userId: user.id }, create: { userId: user.id, ...row }, update: row });

  try {
    const { subject, intro, ignore } = t.codeMail;
    await sendMail({
      to: user.email,
      subject: subject(code),
      text: `${intro}\n\n${code}\n\n${ignore}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:440px;margin:0 auto;padding:32px 24px;background:#09090b;color:#fafafa;border-radius:12px">
<p style="margin:0 0 24px;font-size:22px;font-weight:bold;letter-spacing:1px">WATCH<span style="color:#fbbf24">NEST</span></p>
<p style="margin:0 0 16px;font-size:15px">${intro}</p>
<p style="margin:0 0 24px;font-size:34px;font-weight:bold;letter-spacing:8px;color:#fbbf24">${code}</p>
<p style="margin:0;font-size:13px;color:#a1a1aa">${ignore}</p>
</div>`,
    });
    return { ok: true };
  } catch (error) {
    // Without this row the page says that nothing was sent, and "send again" works at once.
    await db.emailCode.deleteMany({ where: { userId: user.id } });
    console.error("Could not send a code:", error instanceof Error ? error.message : error);
    return { ok: false, message: t.messages.codeNotSent };
  }
}

/** Checks a typed code and, if it's right, marks the address as verified. */
export async function verifyCode(user: { id: string; email: string }, code: string): Promise<"ok" | "wrong" | "expired"> {
  const row = await db.emailCode.findUnique({ where: { userId: user.id } });
  if (!row || row.email !== user.email || row.expiresAt.getTime() <= Date.now()) return "expired";
  // Counted before comparing and in one step, so many guesses at the same
  // moment can't slip past the limit.
  const { count } = await db.emailCode.updateMany({
    where: { userId: user.id, codeHash: row.codeHash, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (!count) return "expired";
  if (!timingSafeEqual(Buffer.from(hashCode(user.id, code)), Buffer.from(row.codeHash))) return "wrong";

  await db.$transaction([
    db.user.update({ where: { id: user.id, email: row.email }, data: { emailStatus: "VERIFIED" } }),
    db.emailCode.deleteMany({ where: { userId: user.id } }),
  ]);
  return "ok";
}

/** For the page: was a code sent that still works, and how long until another may be sent? */
export async function getCodeState(user: { id: string; email: string }) {
  await connection();
  const row = await db.emailCode.findUnique({ where: { userId: user.id } });
  const now = Date.now();
  if (!row || row.email !== user.email || row.expiresAt.getTime() <= now) return { sent: false, wait: 0 };
  return { sent: true, wait: Math.max(0, Math.ceil((row.createdAt.getTime() + COOLDOWN_MS - now) / 1000)) };
}
