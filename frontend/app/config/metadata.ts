/**
 * Centralized SEO metadata configuration
 * Provides consistent branding and defaults across the site
 */

export const siteConfig = {
    name: process.env.NEXT_PUBLIC_SITE_NAME || "Jeevan Wellness",
    description:
        process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
        "Jeevan Wellness brings thoughtful wellness products and everyday care for every life.",
    tagline: "Wellness for every life.",
    url: process.env.NEXT_PUBLIC_SITE_URL || "https://jeevanwellness.com",
    ogImage: "/icon.png",
    logoImage: "/icon.png",
    twitterHandle: "",
    author: process.env.NEXT_PUBLIC_SITE_NAME || "Jeevan Wellness",
    keywords: [
        "Jeevan Wellness",
        "wellness products",
        "health and wellness",
        "everyday wellness",
        "wellness for every life",
    ],
};

export const defaultMetadata = {
    title: {
        default: siteConfig.name,
        template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
    keywords: siteConfig.keywords,
    authors: [{ name: siteConfig.author }],
    creator: siteConfig.author,
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
        },
    },
    openGraph: {
        type: "website",
        locale: "en_IN",
        url: siteConfig.url,
        siteName: siteConfig.name,
        title: siteConfig.name,
        description: siteConfig.description,
        images: [
            {
                url: `${siteConfig.url}${siteConfig.ogImage}`,
                width: 512,
                height: 512,
                alt: siteConfig.name,
                type: "image/png",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: siteConfig.name,
        description: siteConfig.description,
        images: [`${siteConfig.url}${siteConfig.ogImage}`],
        creator: siteConfig.twitterHandle ? `@${siteConfig.twitterHandle}` : undefined,
    },
    alternates: {
        canonical: siteConfig.url,
    },
};
