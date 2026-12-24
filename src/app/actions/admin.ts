"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/auth/session";
import { requestText } from "@/lib/i18n/request";

export type AdminActionState = { ok: boolean; message: string } | null;

const reviewIdSchema = z.object({ reviewId: z.string().min(1).max(64) });

// Server Actions are public HTTP endpoints: the admin check happens here on
// the server, not just by hiding the button from other users.
export async function deleteReviewAsAdmin(_prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await getCurrentUser();
  const { messages } = await requestText();
  if (!isAdmin(user)) return { ok: false, message: messages.noPermission };

  const parsed = reviewIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: messages.reviewNotFound };

  // deleteMany doesn't throw if someone else removed it a moment earlier.
  const { count } = await db.review.deleteMany({ where: { id: parsed.data.reviewId } });
  refresh();
  return count ? { ok: true, message: messages.reviewDeleted } : { ok: false, message: messages.reviewAlreadyDeleted };
}
