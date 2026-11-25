// Public base URL of the site, used for canonical links, Open Graph,
// the sitemap and structured data. Set SITE_URL when deployed.
export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const SITE_NAME = "WatchNest";

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
