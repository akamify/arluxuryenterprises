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
    heading: "The Science of Calm",
    subtitle:
      "Formulated with rigorous clinical oversight to deliver tangible, lasting results without disrupting the skin's natural barrier.",
    cards: [
      {
        title: "Adaptogenic Core",
        description:
          "Ashwagandha and Reishi extracts work synergistically to lower cortisol markers directly within the skin's epidermal layers.",
        imageTitle: "Botanical Purity",
        imageUrl:
          "https://lh3.googleusercontent.com/aida-public/AB6AXuC5E5GMnFRLHaG-MCTxxM8W9UQX_D5o_Fazkbfa2GG4bXGdk77Mp5tLI_zRV4-bYJlSNA-krzSkdrLAi5NRqE4H1I54hEjtjiXT7xocO4jYpDBRojG2vFrq4Fpvxzk7sOMnkVxn_ffuA7oMpEjFZaGbWVTqF7rTNLzrPIuuye15Vod9HqYwh2nG3szpobFL0x19zUBJ-Zp_j6Udb3tM6hleHSFqZmymxa98aOvvNGViypTy-I4Gvkn7",
      },
      {
        title: "Deep Hydration",
        description:
          "Multi-molecular weight hyaluronic acid ensures profound moisture penetration across all epidermal layers, plumping from within.",
        imageTitle: "Mindful Ritual",
        imageUrl:
          "https://lh3.googleusercontent.com/aida-public/AB6AXuBeB7uEhqObITdfARxQYw3HKOYnhWBI5wJVnHApMgxzWCmwSK8BerL7NxRAu9W7OjUOD2IRAyw0cDEuOlaHXVSiYIr3NnJqR0ICX9esrc4uqOrBfnLitnQ6_ZbYCrAj7Q2Ku3EPpcneU55d8piHCGNHdUadQIBfIV4mO3vKX8ZvkepwThZn_e4k1s4FEnJo5GGdTsxp7zoT-1NwYMntdSDEVRfIjCismCGn25fi-doy9Xo7Gxim7B-z",
      },
    ],
  },
  ritual: {
    heading: "Ritual Guidance",
    subtitle: "Incorporate seamlessly into your daily routine for optimal restorative benefits.",
    imageUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuChRPt33CVZq6rcNxB0hdQ96KyMAsXl72jfypOCCLAZ4eerXr0azvkgNnu3PH17uwqL0CmgOoZ-eYJHqJ7GK2d0iJ26CFRMLW1tDnY-ZvNAwnjR1cdCxV4YqVr1i_jQl_BxATCKY48dDZngZ0nAsnZoAj_NXOlKWuyNlxxIXqipb9xfjmu9cbwrF8dTicjvfmt2bv8KrniMyFcPEAv7LkgUzKZQ6TN3YwV_HaloQUN3HfPmV_oN-WaP",
    steps: [
      {
        title: "Cleanse & Prep",
        description:
          "Begin with a freshly cleansed face. Leave the skin slightly damp to maximize the serum's absorption capabilities.",
      },
      {
        title: "Apply 3-4 Drops",
        description:
          "Dispense the serum directly into your palms. Gently press the liquid into your face, neck, and decolletage using upward motions.",
      },
      {
        title: "Seal with Moisture",
        description:
          "Follow immediately with your favorite moisturizer or facial oil to lock in the active botanical ingredients.",
      },
    ],
  },
};

export const defaultPublicSettings: PublicSettings = {
  storeName: process.env.NEXT_PUBLIC_SITE_NAME || "Jeevan Wellness",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@jeevanwellness.com",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+91 79053 25078",
  address: process.env.NEXT_PUBLIC_SUPPORT_LOCATION || "India",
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
    lovedCustomerCount: 7000,
    ctaProductId: null,
    ctaProduct: null,
  },
  faqs: [],
  videoTestimonials: [],
  productDetailContent: defaultProductDetailContent,
};

export function buildWhatsAppUrl(
  phone = defaultPublicSettings.supportPhone,
  message = "Hi Jeevan Wellness, I want to enquire about bulk buy.",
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

export async function fetchPublicSettings() {
  const response = await fetchWithTimeout("/api/site-settings", { cache: "no-store" });
  if (!response.ok) throw new Error("Settings request failed");
  const payload = (await response.json()) as { data?: Partial<PublicSettings> };
  return {
    ...defaultPublicSettings,
    ...payload.data,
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
    videoTestimonials: payload.data?.videoTestimonials || defaultPublicSettings.videoTestimonials,
    productDetailContent: payload.data?.productDetailContent || defaultPublicSettings.productDetailContent,
  };
}
