import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", "/ajustes", "/inicio", "/biblioteca", "/buscar"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
