import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/lib/db";
import type { MediaType } from "@/lib/tmdb/types";
import { toDbMediaType } from "./library";

// Data access for users' own lists. As in library.ts, `userId` is always the
// signed-in user from the session. The only function that returns someone
// else's data is getSharedList, which needs the secret from the share link.

/** All lists of the signed-in user, last changed first, with a few posters each. */
export async function getUserLists(userId: string) {
  return db.list.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      shareId: true,
      _count: { select: { items: true } },
      items: { orderBy: { addedAt: "asc" }, take: 4, select: { id: true, posterPath: true } },
    },
  });
}

/** One list for its owner's page; null if it doesn't exist or isn't theirs. */
export async function getOwnList(userId: string, listId: string) {
  return db.list.findFirst({
    where: { id: listId, userId },
    include: { items: { orderBy: { addedAt: "asc" } } },
  });
}

/** The user's lists by name, each saying whether it already contains this title. */
export async function getListsForTitle(userId: string, mediaType: MediaType, tmdbId: number) {
  const lists = await db.list.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      items: { where: { tmdbId, mediaType: toDbMediaType(mediaType) }, select: { id: true } },
    },
  });
  return lists.map((list) => ({ id: list.id, name: list.name, included: list.items.length > 0 }));
}

/**
 * A shared list for anyone who has its link. Selects only what the public page
 * shows, so private fields (email, user id, list id) can't end up in it.
 * cache(): the page and its metadata share one lookup.
 */
export const getSharedList = cache(async (shareId: string) => {
  // Read at request time: when sharing is turned off the link must stop working at once.
  await connection();
  if (!/^[\w-]{22}$/.test(shareId)) return null;
  return db.list.findUnique({
    where: { shareId },
    select: {
      name: true,
      description: true,
      items: {
        orderBy: { addedAt: "asc" },
        select: { tmdbId: true, mediaType: true, title: true, posterPath: true },
      },
      user: { select: { username: true, displayName: true, avatarColor: true, photo: { select: { id: true } } } },
    },
  });
});
