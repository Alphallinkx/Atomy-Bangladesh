import type { MetadataRoute } from "next";

import { adminPath, site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/media/"],
      disallow: [adminPath, "/api/"],
    },
    sitemap: new URL("/sitemap.xml", site.url).toString(),
  };
}
