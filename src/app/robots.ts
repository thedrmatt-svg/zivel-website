import type { MetadataRoute } from "next";
import { isPublicProduction } from "@/lib/indexing-policy";

// Evaluate the environment at request time, not into a cached metadata asset.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    // API routes are editor/auth-only, not public rendering dependencies.
    // robots.txt is not access control; those routes enforce their own auth.
    rules: isPublicProduction()
      ? { userAgent: "*", allow: "/", disallow: "/api/" }
      : { userAgent: "*", disallow: "/" },
    sitemap: "https://www.zivel.com/sitemap.xml",
  };
}
