import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Geist_Mono, Manrope } from "next/font/google";
import "./globals.css";
import "lenis/dist/lenis.css";
import CloseCursorOverlay from "./components/CloseCursorOverlay";
import PublicFrame from "./components/PublicFrame";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";
import SmoothScrollProvider from "./components/SmoothScrollProvider";
import { defaultMetadata, siteConfig } from "./config/metadata";
import { META_PIXEL_ID } from "./utils/metaPixel";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const bodoniModa = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800", "900"],
});

/**
 * Global metadata configuration
 * Applies to all pages unless overridden by page-specific metadata
 */
const backendBaseUrl =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://jeevan-wellness.onrender.com";

export async function generateMetadata(): Promise<Metadata> {
  let faviconUrl = "";
  let brandName = siteConfig.name;
  try {
    const trimmedBase = backendBaseUrl.trim();
    const base = /^https?:\/\//i.test(trimmedBase)
      ? trimmedBase
      : /^(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(trimmedBase)
        ? `http://${trimmedBase}`
        : `https://${trimmedBase}`;
    const response = await fetch(`${base.replace(/\/$/, "")}/admin/settings/public`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (response.ok) {
      const settings = await response.json();
      faviconUrl = settings?.data?.seo?.faviconUrl || "";
      brandName = settings?.data?.storeName?.trim() || siteConfig.name;
    }
  } catch {
    // Settings may be unavailable during startup; omit the configured icon safely.
  }

  return {
  ...defaultMetadata,
  title: {
    default: brandName,
    template: `%s | ${brandName}`,
  },
  metadataBase: siteConfig.url ? new URL(siteConfig.url) : undefined,
  manifest: "/manifest.webmanifest",
  icons: faviconUrl ? {
    icon: [{ url: faviconUrl }],
    shortcut: [{ url: faviconUrl }],
    apple: [{ url: faviconUrl }],
  } : undefined,
  formatDetection: {
    telephone: true,
    email: true,
  },
  verification: {
    google: (() => {
      const codes = [
        process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        process.env.NEXT_PUBLIC_GOOGLE_MERCHANT_VERIFICATION ??
        "uni4iST7WXBBAu_BYMDgeO12xKGt8NYS4DD6gRb1Xt0",
      ].filter(Boolean) as string[];

      return codes.length === 1 ? codes[0] : codes;
    })(),
  },
  };
}

/**
 * Viewport configuration for responsive design
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#0d746c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');
`,
          }}
        />
        {/* JSON-LD Schema for Organization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: siteConfig.name,
              url: siteConfig.url,
              logo: `${siteConfig.url}${siteConfig.logoImage}`,
              description: siteConfig.description,
              sameAs: [],
            }),
          }}
        />

        {/* JSON-LD Schema for Website */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: siteConfig.name,
              url: siteConfig.url,
              description: siteConfig.description,
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
                },
                query_input: "required name=search_term_string",
              },
            }),
          }}
        />
      </head>

      <body
        suppressHydrationWarning
        className={`${manrope.variable} ${geistMono.variable} ${bodoniModa.variable} antialiased`}
      >
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
        <SmoothScrollProvider />
        <ServiceWorkerRegistration />
        <PublicFrame>{children}</PublicFrame>
        <CloseCursorOverlay />
      </body>
    </html>
  );
}
