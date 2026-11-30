import { NextResponse } from "next/server";
import { siteConfig } from "../config/metadata";
export const dynamic = "force-static";
const routes = ["/", "/product", "/about", "/hiring", "/contact", "/faqs", "/support", "/shipping-info", "/return-policy", "/refund-policy", "/privacy-policy", "/terms-and-conditions"];
const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function GET() {
  const urls = routes.map(path => `<url><loc>${escapeXml(siteConfig.url + path)}</loc><changefreq>${path === "/" || path === "/product" ? "weekly" : "monthly"}</changefreq><priority>${path === "/" ? "1.0" : path === "/product" ? "0.9" : "0.6"}</priority></url>`).join("\n");
  return new NextResponse(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
