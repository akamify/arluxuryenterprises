import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import "./storefront.css";
import PublicFrame from "./components/PublicFrame";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";
import { defaultMetadata, siteConfig } from "./config/metadata";
import { META_PIXEL_ID } from "./utils/metaPixel";

export const metadata: Metadata = {
  ...defaultMetadata,
  metadataBase: new URL(siteConfig.url),
  manifest: "/manifest.webmanifest",
  icons: { icon: "/images/ar-clean-icon.png", apple: "/images/ar-clean-logo-192.webp" },
  formatDetection: { telephone: true, email: true },
  verification: { google: [process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION, process.env.NEXT_PUBLIC_GOOGLE_MERCHANT_VERIFICATION].filter(Boolean) as string[] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true, themeColor: "#0B234B" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>
    <Script id="store-structured-data" type="application/ld+json" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: siteConfig.name, url: siteConfig.url, description: siteConfig.description, logo: `${siteConfig.url}${siteConfig.logoImage}` }).replace(/</g, "\\u003c") }} />
    <Script id="store-analytics" strategy="lazyOnload">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`}</Script>
    <ServiceWorkerRegistration />
    <PublicFrame>{children}</PublicFrame>
  </body></html>;
}
