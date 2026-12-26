"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { finishSetup, getCurrentUser, requireUser } from "@/lib/auth/session";
import { toDbMediaType } from "@/lib/data/library";
import { db } from "@/lib/db";
import { localePath } from "@/lib/i18n/config";
import { requestLocale, requestText } from "@/lib/i18n/request";
import { hasProfanity } from "@/lib/moderation/profanity";
import { findDetails } from "@/lib/tmdb/tmdb";
import { titleRefSchema } from "@/lib/validation/library";
import {
  listEditSchema,
  type ListFormState,
  listItemSchema,
  listRefSchema,
  listSchema,
  MAX_LIST_ITEMS,
  MAX_LISTS,
  sharingSchema,
} from "@/lib/validation/lists";

// Server Actions are public HTTP endpoints, so each one checks the session and
// puts the user's id in the database filter: a list id that belongs to someone
// else simply matches nothing.

// Lists can be shared with a link, so their texts follow the same rules as nicks.
function offensiveFields(list: { name: string; description: string | null }, message: string) {
  const name = hasProfanity(list.name) ? [message] : undefined;
  const description = list.description && hasProfanity(list.description) ? [message] : undefined;
  return name || description ? { name, description } : null;
}

/** The form on /lists: creates an empty list and opens it. */
export async function createList(_prev: ListFormState, formData: FormData): Promise<ListFormState> {
  const user = await requireUser("/lists");
  const t = await requestText();
  const parsed = listSchema(t).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const offensive = offensiveFields(parsed.data, t.messages.listOffensive);
  if (offensive) return { fieldErrors: offensive };
  if ((await db.list.count({ where: { userId: user.id } })) >= MAX_LISTS) return { message: t.messages.tooManyLists(MAX_LISTS) };

  const list = await db.list.create({ data: { ...parsed.data, userId: user.id } });
  redirect(localePath(`/lists/${list.id}`, await requestLocale()));
}

export async function updateList(_prev: ListFormState, formData: FormData): Promise<ListFormState> {
  const user = await requireUser("/lists");
  const t = await requestText();
  const parsed = listEditSchema(t).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const offensive = offensiveFields(parsed.data, t.messages.listOffensive);
  if (offensive) return { fieldErrors: offensive };
  const { listId, ...data } = parsed.data;

  const { count } = await db.list.updateMany({ where: { id: listId, userId: user.id }, data });
  if (!count) return { message: t.messages.listGone };
  refresh();
  return { ok: true, message: t.messages.listSaved };
}

export async function deleteList(formData: FormData) {
  const user = await requireUser("/lists");
  const parsed = listRefSchema.safeParse(Object.fromEntries(formData));
  if (parsed.success) {
    await db.list.deleteMany({ where: { id: parsed.data.listId, userId: user.id } });
  }
  redirect(localePath("/lists", await requestLocale()));
}

/** Turns the share link on or off. Every link is new; an old one never works again. */
export async function setSharing(formData: FormData) {
  const user = await requireUser("/lists");
  const parsed = sharingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { listId, share } = parsed.data;

  if (share === "on") {
    // 128 random bits: the link can't be guessed, unlike a counter or the list's name.
    const shareId = randomBytes(16).toString("base64url");
    // Only if not shared yet, so a double click doesn't replace a link already sent to someone.
    await db.list.updateMany({ where: { id: listId, userId: user.id, shareId: null }, data: { shareId } });
  } else {
    await db.list.updateMany({ where: { id: listId, userId: user.id }, data: { shareId: null } });
  }
  refresh();
}

export async function removeFromList(formData: FormData) {
  const user = await requireUser("/lists");
  const parsed = listItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { listId, mediaType, tmdbId } = parsed.data;
  await db.listItem.deleteMany({
    where: { listId, list: { userId: user.id }, tmdbId, mediaType: toDbMediaType(mediaType) },
  });
  refresh();
}

export type ListActionResult = { ok: true } | { ok: false; error: string };

/** The checkboxes on a title's page: adds the title to one list or takes it out. */
export async function setInList(input: {
  listId: string;
  mediaType: string;
  tmdbId: number;
  included: boolean;
}): Promise<ListActionResult> {
  const user = await getCurrentUser();
  const { messages } = await requestText();
  const invalid = { ok: false as const, error: messages.invalid };
  if (!user) return { ok: false, error: messages.signedOut };
  await finishSetup(user);
  const parsed = listItemSchema.safeParse(input);
  if (!parsed.success || typeof input.included !== "boolean") return invalid;
  const { listId, mediaType, tmdbId } = parsed.data;

  const list = await db.list.findFirst({
    where: { id: listId, userId: user.id },
    select: { id: true, _count: { select: { items: true } } },
  });
  if (!list) return { ok: false, error: messages.listGone };
  const key = { listId: list.id, tmdbId, mediaType: toDbMediaType(mediaType) };

  if (input.included) {
    if (list._count.items >= MAX_LIST_ITEMS) {
      return { ok: false, error: messages.listFull(MAX_LIST_ITEMS) };
    }
    // Title and poster come from TMDB on the server, never from the browser.
    const details = await findDetails(mediaType, tmdbId, "en");
    if (!details) return invalid;
    await db.listItem.upsert({
      where: { listId_tmdbId_mediaType: key },
      create: { ...key, title: details.title, posterPath: details.posterPath },
      update: {},
    });
    // Moves the list to the top of "last changed".
    await db.list.update({ where: { id: list.id }, data: { updatedAt: new Date() } });
  } else {
    await db.listItem.deleteMany({ where: key });
  }
  refresh();
  return { ok: true };
}

/** "New list" on a title's page: creates a list that already contains the title. */
export async function createListWithTitle(input: {
  name: string;
  mediaType: string;
  tmdbId: number;
}): Promise<ListActionResult> {
  const user = await getCurrentUser();
  const t = await requestText();
  const { messages } = t;
  const invalid = { ok: false as const, error: messages.invalid };
  if (!user) return { ok: false, error: messages.signedOut };
  await finishSetup(user);
  const list = listSchema(t).pick({ name: true }).safeParse(input);
  if (!list.success) return { ok: false, error: list.error.issues[0].message };
  if (hasProfanity(list.data.name)) return { ok: false, error: messages.listOffensive };
  const title = titleRefSchema.safeParse(input);
  if (!title.success) return invalid;
  if ((await db.list.count({ where: { userId: user.id } })) >= MAX_LISTS) return { ok: false, error: messages.tooManyLists(MAX_LISTS) };

  const { mediaType, tmdbId } = title.data;
  const details = await findDetails(mediaType, tmdbId, "en");
  if (!details) return invalid;
  await db.list.create({
    data: {
      userId: user.id,
      name: list.data.name,
      items: {
        create: {
          tmdbId,
          mediaType: toDbMediaType(mediaType),
          title: details.title,
          posterPath: details.posterPath,
        },
      },
    },
  });
  refresh();
  return { ok: true };
}
