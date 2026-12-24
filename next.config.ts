import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
// HTTPS-only rules apply once the site is deployed with an https:// SITE_URL;
// a local demo (dev or `next start`) runs on plain HTTP.
const isHttps = (process.env.SITE_URL ?? "").startsWith("https://");

// Content Security Policy: the browser only loads scripts, styles, images and
// connections from the sources listed here, which limits what injected code
// could do (XSS). Nonces would allow dropping 'unsafe-inline' for scripts, but
// they force every page to render per request and disable the prerendered
// static shell, so the nonce-free policy from the Next.js docs is used.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  // Trailers: only YouTube's privacy-enhanced (no-cookie) player may be embedded.
  "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Don't let browsers guess file types (stops some content-sniffing attacks).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Older browsers' equivalent of frame-ancestors: no embedding in iframes (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Send only the origin, not full URLs (which may contain search terms), to other sites.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The app never needs these device features.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Tell browsers to always use HTTPS for this site (only when deployed on HTTPS).
  ...(isHttps ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Don't advertise the framework in an "X-Powered-By" header.
  poweredByHeader: false,
  // Put title/description/Open Graph tags in <head> for every client instead of
  // streaming them into <body> later. Next.js says Googlebot reads streamed
  // tags, but other crawlers and SEO tools (e.g. Lighthouse) only check <head>.
  // TMDB details are cached, so waiting for them costs little.
  // Production only: in `next dev` this setting makes /movie and /tv pages throw
  // "did not produce a static shell" (a dev-only check; `next start` is fine).
  ...(isDev ? {} : { htmlLimitedBots: /.*/ }),
  images: {
    // Posters and photos come from TMDB's image CDN; allow only that path.
    remotePatterns: [new URL("https://image.tmdb.org/t/p/**")],
    // The defaults plus 2560, so sharp (2x) laptop screens don't have to load 3840.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3840],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
