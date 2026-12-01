// app/robots.ts
import type { MetadataRoute } from "next";

import { SITE_URL as BASE_URL } from "@/src/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/admin", "/account", "/cart", "/checkout", "/api", "/login", "/register", "/reset-password"],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
