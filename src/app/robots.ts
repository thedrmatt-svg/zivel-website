import type { MetadataRoute } from "next";

// Keep one authoritative, unchanged public robots policy. Environment/host
// indexing controls are response headers from next.config.ts, including here.
// Non-public copies must allow crawling so crawlers can discover their noindex
// responses; Disallow: / could leave already discovered URLs in search results.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    // API routes are editor/auth-only, not public rendering dependencies.
    // robots.txt is not access control; those routes enforce their own auth.
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: "https://www.zivel.com/sitemap.xml",
  };
}
