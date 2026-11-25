import type { Metadata } from "next";
﻿const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "http://localhost:3000";
export const siteConfig = {
  name: "AR CLEAN",
  description: "Four everyday cleaning essentials in one ₹299 combo pack. Discover AR CLEAN cleaning concentrate, glass cleaner, dish wash liquid and toilet cleaner.",
  tagline: "A cleaner home, made simple.",
  url: /^https?:\/\//i.test(configuredUrl) ? configuredUrl.replace(/\/$/, "") : `https://${configuredUrl.replace(/\/$/, "")}`,
  ogImage: "/images/ar-clean-pack-800.webp",
  logoImage: "/brand-icon.svg",
  twitterHandle: "",
  author: "AR CLEAN · A R Luxury Enterprises",
  keywords: ["AR CLEAN", "home cleaning combo", "cleaning concentrate", "glass cleaner", "dish wash liquid", "toilet cleaner", "cleaning combo 299"],
};
export const defaultMetadata: Metadata = {
  title: { default: "AR CLEAN | Home Cleaning Combo Pack", template: "%s | AR CLEAN" },
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  authors: [{ name: siteConfig.author }],
  creator: siteConfig.author,
  robots: { index: true, follow: true },
  openGraph: { type: "website", locale: "en_IN", url: siteConfig.url, siteName: siteConfig.name, title: "AR CLEAN | Home Cleaning Combo Pack", description: siteConfig.description, images: [{ url: siteConfig.ogImage, width: 800, height: 800, alt: "AR CLEAN ₹299 combo pack" }] },
  twitter: { card: "summary_large_image", title: "AR CLEAN | Home Cleaning Combo Pack", description: siteConfig.description, images: [siteConfig.ogImage] },
};
