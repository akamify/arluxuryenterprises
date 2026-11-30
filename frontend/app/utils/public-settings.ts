import { siteInfo } from "./site-info";
export type PublicSettings = {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  socialLinks?: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    twitter?: string;
  };
  seo?: {
    title?: string;
    description?: string;
    logoUrl?: string;
    faviconUrl?: string;
  };
  instagramReels?: {
    enabled?: boolean;
    handle?: string;
  };
  shipping?: {
    defaultCourier?: string;
    freeShippingThreshold?: number;
    returnWindowDays?: number;
  };
  homepage?: {
    lovedCustomerCount?: number;
    ctaProductId?: number | null;
    ctaProduct?: {
      product_id?: number | string;
      name?: string;
      title?: string;
      slug?: string;
      price?: number;
      selling_price?: number;
      quantity?: number;
      product_image?: string[];
      href?: string;
    } | null;
  };
  faqs?: Array<{
    id?: string;
    q?: string;
    a?: string;
  }>;
  videoTestimonials?: Array<{
    name?: string;
    designation?: string;
    description?: string;
    videoUrl?: string;
    thumbnailUrl?: string;
  }>;
  productDetailContent?: ProductDetailContent;
};

export type ProductDetailContent = {
  science?: {
    heading?: string;
    subtitle?: string;
    cards?: Array<{
      title?: string;
      description?: string;
      imageTitle?: string;
      imageUrl?: string;
    }>;
  };
  ritual?: {
    heading?: string;
    subtitle?: string;
    imageUrl?: string;
    steps?: Array<{
      title?: string;
      description?: string;
    }>;
  };
};

export const defaultProductDetailContent: ProductDetailContent = {
  science: {
    heading: "Four essentials, one combo",
    subtitle: "Everyday cleaning products for your home.",
    cards: [],
  },
  ritual: {
    heading: "Usage & care",
    subtitle: "Follow the instructions on each bottle.",
    imageUrl: "/images/ar-clean-pack-800.webp",
    steps: [
      {
        title: "Read the label",
        description:
          "Check dilution instructions and surface compatibility before use.",
      },
      {
        title: "Keep products separate",
        description:
          "Never mix cleaning products. Avoid contact with eyes and skin.",
      },
      {
        title: "Store with care",
        description: "Keep bottles closed and out of reach of children.",
      },
    ],
  },
};

export const defaultPublicSettings: PublicSettings = {
  storeName: siteInfo.name,
  supportEmail: siteInfo.supportEmail,
  supportPhone: siteInfo.supportPhone,
  address: siteInfo.supportLocation,
  socialLinks: {
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM || "#",
    facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK || "#",
    youtube: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE || "#",
    twitter: process.env.NEXT_PUBLIC_SOCIAL_TWITTER || "#",
  },
  seo: {
    logoUrl: "",
    faviconUrl: "",
  },
  instagramReels: {
    enabled: false,
    handle: "",
  },
  shipping: {
    defaultCourier: "",
    freeShippingThreshold: 0,
    returnWindowDays: 0,
  },
  homepage: {
    lovedCustomerCount: 0,
    ctaProductId: null,
    ctaProduct: null,
  },
  faqs: [],
  videoTestimonials: [],
  productDetailContent: defaultProductDetailContent,
};

export function buildWhatsAppUrl(
  phone = defaultPublicSettings.supportPhone,
  message = "Hi AR CLEAN, I would like to enquire about the cleaning combo pack.",
) {
  const digits = String(phone || "").replace(/\D/g, "");
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;

  if (!normalizedPhone) return "#";

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

async function fetchWithTimeout(url: string, options?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    return await fetch(url, {
      ...options,
      signal: options?.signal || controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

let settingsRequest: Promise<PublicSettings> | null = null;

async function loadPublicSettings(): Promise<PublicSettings> {
  const response = await fetchWithTimeout("/api/site-settings", {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Settings request failed");
  const payload = (await response.json()) as { data?: Partial<PublicSettings> };
  return {
    ...defaultPublicSettings,
    ...payload.data,
    storeName: siteInfo.name,
    supportEmail: /jeevan|purefire|slcreation/i.test(
      payload.data?.supportEmail || "",
    )
      ? siteInfo.supportEmail
      : payload.data?.supportEmail || siteInfo.supportEmail,
    socialLinks: {
      ...defaultPublicSettings.socialLinks,
      ...(payload.data?.socialLinks || {}),
    },
    seo: {
      ...defaultPublicSettings.seo,
      ...(payload.data?.seo || {}),
    },
    instagramReels: {
      ...defaultPublicSettings.instagramReels,
      ...(payload.data?.instagramReels || {}),
    },
    homepage: {
      ...defaultPublicSettings.homepage,
      ...(payload.data?.homepage || {}),
    },
    shipping: {
      ...defaultPublicSettings.shipping,
      ...(payload.data?.shipping || {}),
    },
    faqs: payload.data?.faqs || defaultPublicSettings.faqs,
    videoTestimonials:
      payload.data?.videoTestimonials ||
      defaultPublicSettings.videoTestimonials,
    productDetailContent:
      payload.data?.productDetailContent ||
      defaultPublicSettings.productDetailContent,
  };
}

// Reuse settings across contact, policy and account pages within a visit.
export function fetchPublicSettings(): Promise<PublicSettings> {
  if (!settingsRequest)
    settingsRequest = loadPublicSettings().catch((error) => {
      settingsRequest = null;
      throw error;
    });
  return settingsRequest;
}
