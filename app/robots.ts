// app/robots.ts
import type { MetadataRoute } from "next";

import { SITE_URL as BASE_URL, SITE_INDEXING_ENABLED } from "@/src/config/site";

export default function robots(): MetadataRoute.Robots {
  if (!SITE_INDEXING_ENABLED) return { rules: { userAgent: "*", disallow: "/" } };

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/admin", "/account", "/cart", "/checkout", "/api", "/login", "/register", "/reset-password"],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
