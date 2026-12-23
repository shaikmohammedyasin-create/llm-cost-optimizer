import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Report pages carry share-uuid paths; keep them out of search indexes.
        disallow: ["/r/", "/api/"],
      },
    ],
  };
}
