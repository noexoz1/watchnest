import "server-only";

import { cacheLife } from "next/cache";

export const DAY_MS = 86_400_000;

/** Days since 1970 (UTC). Cached, so pages that change daily can still be prerendered. */
export async function today() {
  "use cache";
  cacheLife("hours");
  return Math.floor(Date.now() / DAY_MS);
}
