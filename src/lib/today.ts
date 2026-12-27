import "server-only";

import { cacheLife } from "next/cache";
import { siteDay } from "./site-day";

/**
 * Today as days since 1970. Cached, so pages that change daily can still be
 * prerendered, but only briefly: the new day should show soon after midnight.
 */
export async function today() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return siteDay(Date.now());
}
