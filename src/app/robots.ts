import type { MetadataRoute } from "next";
import { LOCALES, localePath } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or user-specific pages have nothing for search engines.
      disallow: [
        "/avatars/",
        ...["/profile", "/lists", "/login", "/register", "/verify", "/welcome"].flatMap((path) => LOCALES.map((l) => localePath(path, l))),
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
