import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/en/admin", "/bn/admin", "/en/checkout", "/bn/checkout", "/en/account", "/bn/account"] }], sitemap: `${base}/sitemap.xml` };
}
