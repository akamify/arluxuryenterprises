import type { MetadataRoute } from "next";
import { siteConfig } from "./config/metadata";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/admin/*", "/cart", "/checkout", "/profile", "/orders", "/login", "/order-success", "/order-failed"] }, sitemap: `${siteConfig.url}/sitemap.xml` };
}
