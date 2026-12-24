"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { toDbMediaType } from "@/lib/data/library";
import { db } from "@/lib/db";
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

const TOO_MANY_LISTS = `You can have at most ${MAX_LISTS} lists.`;

/** The form on /lists: creates an empty list and opens it. */
export async function createList(_prev: ListFormState, formData: FormData): Promise<ListFormState> {
  const user = await requireUser("/lists");
  const parsed = listSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  if ((await db.list.count({ where: { userId: user.id } })) >= MAX_LISTS) return { message: TOO_MANY_LISTS };

  const list = await db.list.create({ data: { ...parsed.data, userId: user.id } });
  redirect(`/lists/${list.id}`);
}

export async function updateList(_prev: ListFormState, formData: FormData): Promise<ListFormState> {
  const user = await requireUser("/lists");
  const parsed = listEditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const { listId, ...data } = parsed.data;

  const { count } = await db.list.updateMany({ where: { id: listId, userId: user.id }, data });
  if (!count) return { message: "This list no longer exists." };
  refresh();
  return { ok: true, message: "Your list was saved." };
}

export async function deleteList(formData: FormData) {
  const user = await requireUser("/lists");
  const parsed = listRefSchema.safeParse(Object.fromEntries(formData));
  if (parsed.success) {
    await db.list.deleteMany({ where: { id: parsed.data.listId, userId: user.id } });
  }
  redirect("/lists");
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

const INVALID: ListActionResult = { ok: false, error: "Something went wrong. Reload the page and try again." };
const SIGNED_OUT: ListActionResult = { ok: false, error: "You are logged out. Log in again to change your lists." };

/** The checkboxes on a title's page: adds the title to one list or takes it out. */
export async function setInList(input: {
  listId: string;
  mediaType: string;
  tmdbId: number;
  included: boolean;
}): Promise<ListActionResult> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const parsed = listItemSchema.safeParse(input);
  if (!parsed.success || typeof input.included !== "boolean") return INVALID;
  const { listId, mediaType, tmdbId } = parsed.data;

  const list = await db.list.findFirst({
    where: { id: listId, userId: user.id },
    select: { id: true, _count: { select: { items: true } } },
  });
  if (!list) return { ok: false, error: "This list no longer exists." };
  const key = { listId: list.id, tmdbId, mediaType: toDbMediaType(mediaType) };

  if (input.included) {
    if (list._count.items >= MAX_LIST_ITEMS) {
      return { ok: false, error: `A list can hold at most ${MAX_LIST_ITEMS} titles.` };
    }
    // Title and poster come from TMDB on the server, never from the browser.
    const details = await findDetails(mediaType, tmdbId);
    if (!details) return INVALID;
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
  if (!user) return SIGNED_OUT;
  const list = listSchema.pick({ name: true }).safeParse(input);
  if (!list.success) return { ok: false, error: list.error.issues[0].message };
  const title = titleRefSchema.safeParse(input);
  if (!title.success) return INVALID;
  if ((await db.list.count({ where: { userId: user.id } })) >= MAX_LISTS) return { ok: false, error: TOO_MANY_LISTS };

  const { mediaType, tmdbId } = title.data;
  const details = await findDetails(mediaType, tmdbId);
  if (!details) return INVALID;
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
