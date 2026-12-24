import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private or user-specific pages have nothing for search engines.
      disallow: ["/profile", "/lists", "/login", "/register"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
