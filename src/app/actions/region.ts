"use server";

import { cookies } from "next/headers";
import { REGION_COOKIE } from "@/lib/region";
import { getWatchRegions } from "@/lib/tmdb/tmdb";

/**
 * Remembers the country picked in the country selector; "" goes back to the
 * visitor's own country. Changing a cookie makes Next.js render the page again.
 */
export async function setRegion(code: string) {
  const store = await cookies();
  if (code === "") {
    store.delete(REGION_COOKIE);
    return;
  }
  // Server Actions are public, so the value is checked like any other input.
  if (!(await getWatchRegions()).includes(code)) return;
  store.set(REGION_COOKIE, code, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
