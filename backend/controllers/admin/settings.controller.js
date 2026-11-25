import StoreSetting from "../../model/storeSetting.model.js";
import Products from "../../model/product.model.js";
import { uploadToCloudinary } from "../../config/cloudinary.js";
import {
  syncInstagramReels,
  testInstagramConnection,
} from "../../services/instagramReels.service.js";
import {
  syncAllToGoogleSheets,
  testGoogleSheetsConnection,
} from "../../services/googleSheetsSync.service.js";
import { clearCache, getOrSetCache } from "../../utils/cache.js";

const SECRET_MASK = "********";
const MIN_FAQ_QUESTION_CHARS = 8;
const MIN_FAQ_ANSWER_CHARS = 20;
const MAX_FAQ_QUESTION_CHARS = 140;
const MAX_FAQ_ANSWER_CHARS = 800;
const PRODUCT_DETAIL_CONTENT_LIMITS = {
  scienceCount: 2,
  ritualStepCount: 3,
  headingMax: 80,
  subtitleMax: 220,
  titleMax: 80,
  descriptionMax: 360,
  imageTitleMax: 80,
};

const DEFAULT_PRODUCT_DETAIL_CONTENT = {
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

const toProductPath = (product) => {
  const source = String(product?.slug || product?.name || product?.title || "product")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "product";
  return `/product/${encodeURIComponent(String(product.product_id))}/${source}`;
};

const toPublicProduct = (product) => {
  if (!product) return null;
  return {
    product_id: product.product_id,
    name: product.name,
    title: product.title,
    slug: product.slug,
    price: product.price,
    selling_price: product.selling_price,
    quantity: product.quantity,
    product_image: product.product_image || [],
    href: toProductPath(product),
  };
};

const withQuestionMark = (value, maxLength) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (trimmed.endsWith("?")) return trimmed.slice(0, maxLength);
  return `${trimmed.slice(0, Math.max(0, maxLength - 1)).trimEnd()}?`;
};

const withAnswerPunctuation = (value, maxLength) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (/[.?!]$/.test(trimmed)) return trimmed.slice(0, maxLength);
  return `${trimmed.slice(0, Math.max(0, maxLength - 1)).trimEnd()}.`;
};

const trimLimit = (value, maxLength) => String(value || "").trim().slice(0, maxLength);

const normalizeFixedList = (incoming, defaults, count, mapper) =>
  Array.from({ length: count }, (_, index) => mapper(incoming?.[index] || {}, defaults[index] || {}));

const sanitizeProductDetailContent = (input = {}) => {
  const source = input || {};
  const scienceSource = source.science || {};
  const ritualSource = source.ritual || {};
  return {
    science: {
      heading:
        trimLimit(scienceSource.heading, PRODUCT_DETAIL_CONTENT_LIMITS.headingMax) ||
        DEFAULT_PRODUCT_DETAIL_CONTENT.science.heading,
      subtitle:
        trimLimit(scienceSource.subtitle, PRODUCT_DETAIL_CONTENT_LIMITS.subtitleMax) ||
        DEFAULT_PRODUCT_DETAIL_CONTENT.science.subtitle,
      cards: normalizeFixedList(
        Array.isArray(scienceSource.cards) ? scienceSource.cards : [],
        DEFAULT_PRODUCT_DETAIL_CONTENT.science.cards,
        PRODUCT_DETAIL_CONTENT_LIMITS.scienceCount,
        (item, fallback) => ({
          title: trimLimit(item.title, PRODUCT_DETAIL_CONTENT_LIMITS.titleMax) || fallback.title,
          description:
            trimLimit(item.description, PRODUCT_DETAIL_CONTENT_LIMITS.descriptionMax) || fallback.description,
          imageTitle:
            trimLimit(item.imageTitle, PRODUCT_DETAIL_CONTENT_LIMITS.imageTitleMax) || fallback.imageTitle,
          imageUrl: trimLimit(item.imageUrl, 1000) || fallback.imageUrl,
        })
      ),
    },
    ritual: {
      heading:
        trimLimit(ritualSource.heading, PRODUCT_DETAIL_CONTENT_LIMITS.headingMax) ||
        DEFAULT_PRODUCT_DETAIL_CONTENT.ritual.heading,
      subtitle:
        trimLimit(ritualSource.subtitle, PRODUCT_DETAIL_CONTENT_LIMITS.subtitleMax) ||
        DEFAULT_PRODUCT_DETAIL_CONTENT.ritual.subtitle,
      imageUrl: trimLimit(ritualSource.imageUrl, 1000) || DEFAULT_PRODUCT_DETAIL_CONTENT.ritual.imageUrl,
      steps: normalizeFixedList(
        Array.isArray(ritualSource.steps) ? ritualSource.steps : [],
        DEFAULT_PRODUCT_DETAIL_CONTENT.ritual.steps,
        PRODUCT_DETAIL_CONTENT_LIMITS.ritualStepCount,
        (item, fallback) => ({
          title: trimLimit(item.title, PRODUCT_DETAIL_CONTENT_LIMITS.titleMax) || fallback.title,
          description:
            trimLimit(item.description, PRODUCT_DETAIL_CONTENT_LIMITS.descriptionMax) || fallback.description,
        })
      ),
    },
  };
};

const publicFaqs = (settings) =>
  (Array.isArray(settings?.faqs) ? settings.faqs : [])
    .filter((item) => item?.isActive !== false && item?.question && item?.answer)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    .map((item) => ({
      id: String(item._id || item.question),
      q: item.question,
      a: item.answer,
    }));

const publicInstagramReels = (settings) => ({
  enabled: Boolean(settings?.instagramReels?.enabled),
  handle: settings?.instagramReels?.handle || "",
});

const maskAdminSettings = (settings) => {
  if (!settings) return settings;
  return {
    ...settings,
    instagramReels: {
      ...(settings.instagramReels || {}),
      accessToken: settings.instagramReels?.accessToken ? SECRET_MASK : "",
      metaAppSecret: settings.instagramReels?.metaAppSecret ? SECRET_MASK : "",
    },
    googleSheets: {
      ...(settings.googleSheets || {}),
      secret: settings.googleSheets?.secret ? SECRET_MASK : "",
    },
  };
};

const sanitizeShippingSettings = (shipping = {}) => {
  const returnWindowDays = Math.max(0, Math.min(365, Number(shipping.returnWindowDays ?? 0)));
  return {
    ...(shipping || {}),
    defaultCourier: String(shipping.defaultCourier || "").trim(),
    freeShippingThreshold: Math.max(0, Number(shipping.freeShippingThreshold || 0)),
    returnWindowDays: Number.isFinite(returnWindowDays) ? returnWindowDays : 0,
  };
};

const buildCloudinaryVideoThumbnailUrl = (url) => {
  const value = String(url || "").trim();
  if (!value || !value.includes("res.cloudinary.com/") || !value.includes("/upload/")) return "";
  return value
    .replace("/upload/", "/upload/so_0,f_jpg,q_auto/")
    .replace(/\.(mp4|mov|webm|m4v)(\?.*)?$/i, ".jpg$2");
};

const publicSettings = async (settings) => {
  const ctaProductId = Number(settings?.homepage?.ctaProductId || 0);
  const ctaProduct = ctaProductId
    ? await Products.findOne({ product_id: ctaProductId, status: "published" })
      .select("product_id name title slug price selling_price quantity product_image status")
      .lean()
    : null;

  return {
    storeName: settings?.storeName || "Jeevan Wellness",
    supportEmail: settings?.supportEmail || "support@jeevanwellness.com",
    supportPhone: settings?.supportPhone || "+91 79053 25078",
    address: settings?.address || "India",
    socialLinks: settings?.socialLinks || {},
    shipping: {
      defaultCourier: settings?.shipping?.defaultCourier || "",
      freeShippingThreshold: Number(settings?.shipping?.freeShippingThreshold || 0),
      returnWindowDays: Number(settings?.shipping?.returnWindowDays ?? 0),
    },
    seo: {
      logoUrl: settings?.seo?.logoUrl || "",
      faviconUrl: settings?.seo?.faviconUrl || "",
      title: settings?.seo?.title || "",
      description: settings?.seo?.description || "",
    },
    homepage: {
      lovedCustomerCount: Number(settings?.homepage?.lovedCustomerCount ?? 7000),
      ctaProductId: ctaProduct?.product_id || null,
      ctaProduct: toPublicProduct(ctaProduct),
    },
    productDetailContent: sanitizeProductDetailContent(settings?.productDetailContent),
    faqs: publicFaqs(settings),
    videoTestimonials: Array.isArray(settings?.videoTestimonials)
      ? settings.videoTestimonials
        .filter((item) => item?.videoUrl)
        .map((item) => ({
          name: item.name || "",
          designation: item.designation || "",
          description: item.description || "",
          videoUrl: item.videoUrl || "",
          thumbnailUrl: item.thumbnailUrl || buildCloudinaryVideoThumbnailUrl(item.videoUrl),
        }))
      : [],
    instagramReels: publicInstagramReels(settings),
  };
};

const sanitizeVideoTestimonial = (item) => ({
  name: String(item?.name || "").trim(),
  designation: String(item?.designation || "").trim(),
  description: String(item?.description || "").trim(),
  videoUrl: String(item?.videoUrl || "").trim(),
  videoPublicId: String(item?.videoPublicId || "").trim(),
  thumbnailUrl: String(item?.thumbnailUrl || "").trim() || buildCloudinaryVideoThumbnailUrl(item?.videoUrl),
});

const sanitizeFaq = (item, index = 0) => ({
  question: withQuestionMark(item?.question || item?.q || "", MAX_FAQ_QUESTION_CHARS),
  answer: withAnswerPunctuation(item?.answer || item?.a || "", MAX_FAQ_ANSWER_CHARS),
  order: Number.isFinite(Number(item?.order)) ? Number(item.order) : index,
  isActive: item?.isActive !== false,
});

const validateFaq = (faq) => {
  if (faq.question.length < MIN_FAQ_QUESTION_CHARS) {
    return `Question must be at least ${MIN_FAQ_QUESTION_CHARS} characters.`;
  }
  if (faq.answer.length < MIN_FAQ_ANSWER_CHARS) {
    return `Answer must be at least ${MIN_FAQ_ANSWER_CHARS} characters.`;
  }
  return "";
};

const findVideoTestimonialIndex = (settings, id) =>
  (settings.videoTestimonials || []).findIndex((item) => String(item._id) === String(id));

export const getSettings = async (_req, res) => {
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();
  return res.json({ status: true, data: maskAdminSettings(settings) });
};

export const getPublicSettings = async (_req, res) => {
  const payload = await getOrSetCache("publicSettings", async () => {
    const settings = await StoreSetting.findOne({ key: "default" }).lean();
    return { status: true, data: await publicSettings(settings) };
  }, Number(process.env.CACHE_TTL_LONG || 120000));
  return res.json(payload);
};

export const listSettingsProductOptions = async (_req, res) => {
  const products = await Products.find({ status: "published" })
    .select("product_id name title slug price selling_price status")
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();
  return res.json({ status: true, data: products });
};

export const getProductDetailContent = async (_req, res) => {
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();

  return res.json({
    status: true,
    data: sanitizeProductDetailContent(settings?.productDetailContent),
    limits: PRODUCT_DETAIL_CONTENT_LIMITS,
  });
};

export const updateProductDetailContent = async (req, res) => {
  const content = sanitizeProductDetailContent(req.body);
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $set: { productDetailContent: content }, $setOnInsert: { key: "default" } },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  clearCache("publicSettings");
  return res.json({
    status: true,
    data: sanitizeProductDetailContent(settings?.productDetailContent),
  });
};

export const listFaqs = async (_req, res) => {
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();
  return res.json({
    status: true,
    data: (settings.faqs || []).sort((a, b) => Number(a.order || 0) - Number(b.order || 0)),
    limits: {
      questionMin: MIN_FAQ_QUESTION_CHARS,
      answerMin: MIN_FAQ_ANSWER_CHARS,
      questionMax: MAX_FAQ_QUESTION_CHARS,
      answerMax: MAX_FAQ_ANSWER_CHARS,
    },
  });
};

export const createFaq = async (req, res) => {
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  );
  const faq = sanitizeFaq(req.body, settings.faqs?.length || 0);
  const error = validateFaq(faq);
  if (error) return res.status(400).json({ status: false, message: error });

  settings.faqs.push(faq);
  await settings.save();
  clearCache("publicSettings");
  return res.status(201).json({ status: true, data: settings.faqs[settings.faqs.length - 1] });
};

export const updateFaq = async (req, res) => {
  const settings = await StoreSetting.findOne({ key: "default" });
  if (!settings) return res.status(404).json({ status: false, message: "Settings not found" });
  const faq = settings.faqs.id(req.params.id);
  if (!faq) return res.status(404).json({ status: false, message: "FAQ not found" });

  const next = sanitizeFaq({ ...faq.toObject(), ...req.body }, faq.order || 0);
  const error = validateFaq(next);
  if (error) return res.status(400).json({ status: false, message: error });

  faq.set(next);
  await settings.save();
  clearCache("publicSettings");
  return res.json({ status: true, data: faq.toObject() });
};

export const deleteFaq = async (req, res) => {
  const settings = await StoreSetting.findOne({ key: "default" });
  if (!settings) return res.status(404).json({ status: false, message: "Settings not found" });
  const index = (settings.faqs || []).findIndex((item) => String(item._id) === String(req.params.id));
  if (index < 0) return res.status(404).json({ status: false, message: "FAQ not found" });
  settings.faqs.splice(index, 1);
  await settings.save();
  clearCache("publicSettings");
  return res.json({ status: true, message: "FAQ deleted" });
};

export const listVideoTestimonials = async (_req, res) => {
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();

  return res.json({
    status: true,
    testimonials: Array.isArray(settings.videoTestimonials) ? settings.videoTestimonials : [],
  });
};

export const createVideoTestimonial = async (req, res) => {
  const testimonial = sanitizeVideoTestimonial(req.body);

  if (!testimonial.videoUrl) {
    return res.status(400).json({ status: false, message: "Testimonial video is required" });
  }

  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $push: { videoTestimonials: testimonial }, $setOnInsert: { key: "default" } },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  clearCache("publicSettings");
  return res.status(201).json({
    status: true,
    data: settings.videoTestimonials?.[settings.videoTestimonials.length - 1] || testimonial,
  });
};

export const updateVideoTestimonial = async (req, res) => {
  const settings = await StoreSetting.findOne({ key: "default" });

  if (!settings) {
    return res.status(404).json({ status: false, message: "Settings not found" });
  }

  const index = findVideoTestimonialIndex(settings, req.params.id);

  if (index < 0) {
    return res.status(404).json({ status: false, message: "Video testimonial not found" });
  }

  const current = settings.videoTestimonials[index];
  const next = sanitizeVideoTestimonial({
    ...current.toObject(),
    ...req.body,
  });

  if (!next.videoUrl) {
    return res.status(400).json({ status: false, message: "Testimonial video is required" });
  }

  current.set(next);
  await settings.save();

  clearCache("publicSettings");
  return res.json({ status: true, data: current.toObject() });
};

export const deleteVideoTestimonial = async (req, res) => {
  const settings = await StoreSetting.findOne({ key: "default" });

  if (!settings) {
    return res.status(404).json({ status: false, message: "Settings not found" });
  }

  const index = findVideoTestimonialIndex(settings, req.params.id);

  if (index < 0) {
    return res.status(404).json({ status: false, message: "Video testimonial not found" });
  }

  settings.videoTestimonials.splice(index, 1);
  await settings.save();

  clearCache("publicSettings");
  return res.json({ status: true, message: "Video testimonial deleted" });
};

export const updateSettings = async (req, res) => {
  const existing = await StoreSetting.findOne({ key: "default" }).lean();
  const incomingInstagram = req.body?.instagramReels || {};
  const existingInstagram = existing?.instagramReels || {};
  const incomingGoogleSheets = req.body?.googleSheets || {};
  const existingGoogleSheets = existing?.googleSheets || {};
  const incomingTestimonials = Array.isArray(req.body?.videoTestimonials) ? req.body.videoTestimonials : [];
  const incomingHomepage = req.body?.homepage || {};
  const accessToken =
    incomingInstagram.accessToken === SECRET_MASK
      ? existingInstagram.accessToken || ""
      : String(incomingInstagram.accessToken || "").trim();
  const metaAppSecret =
    incomingInstagram.metaAppSecret === SECRET_MASK
      ? existingInstagram.metaAppSecret || ""
      : String(incomingInstagram.metaAppSecret || "").trim();
  const googleSheetsSecret =
    incomingGoogleSheets.secret === SECRET_MASK
      ? existingGoogleSheets.secret || ""
      : String(incomingGoogleSheets.secret || "").trim();
  const payload = {
    storeName: String(req.body?.storeName || "").trim(),
    supportEmail: String(req.body?.supportEmail || "").trim().toLowerCase(),
    supportPhone: String(req.body?.supportPhone || "").trim(),
    address: String(req.body?.address || "").trim(),
    gstin: String(req.body?.gstin || req.body?.gstNumber || "").trim(),
    gstNumber: String(req.body?.gstNumber || req.body?.gstin || "").trim(),
    gstPercentage:
      req.body?.gstPercentage === "" || req.body?.gstPercentage === null || req.body?.gstPercentage === undefined
        ? null
        : Number(req.body.gstPercentage),
    socialLinks: req.body?.socialLinks || {},
    seo: req.body?.seo || {},
    shipping: sanitizeShippingSettings(req.body?.shipping),
    homepage: {
      lovedCustomerCount: Math.max(0, Number(incomingHomepage.lovedCustomerCount ?? 7000)),
      ctaProductId: incomingHomepage.ctaProductId ? Number(incomingHomepage.ctaProductId) : null,
    },
    faqs: Array.isArray(req.body?.faqs)
      ? req.body.faqs
        .map(sanitizeFaq)
        .filter((item) => !validateFaq(item))
      : existing?.faqs || [],
    videoTestimonials: incomingTestimonials
      .map((item) => ({
        name: String(item?.name || "").trim(),
        designation: String(item?.designation || "").trim(),
        description: String(item?.description || "").trim(),
        videoUrl: String(item?.videoUrl || "").trim(),
        videoPublicId: String(item?.videoPublicId || "").trim(),
        thumbnailUrl: String(item?.thumbnailUrl || "").trim() || buildCloudinaryVideoThumbnailUrl(item?.videoUrl),
      }))
      .filter((item) => item.videoUrl),
    instagramReels: {
      enabled: Boolean(incomingInstagram.enabled),
      handle: String(incomingInstagram.handle || "").trim().replace(/^@+/, ""),
      igUserId: String(incomingInstagram.igUserId || "").trim(),
      pageId: String(incomingInstagram.pageId || "").trim(),
      accessToken,
      tokenExpiresAt: String(incomingInstagram.tokenExpiresAt || "").trim(),
      metaAppId: String(incomingInstagram.metaAppId || "").trim(),
      metaAppSecret,
      lastSyncedAt: existingInstagram.lastSyncedAt || null,
      lastSyncStatus: existingInstagram.lastSyncStatus || "",
      lastSyncError: existingInstagram.lastSyncError || "",
    },
    googleSheets: {
      enabled: Boolean(incomingGoogleSheets.enabled),
      appScriptUrl: String(incomingGoogleSheets.appScriptUrl || "").trim(),
      secret: googleSheetsSecret,
      spreadsheetId: String(incomingGoogleSheets.spreadsheetId || "").trim(),
      productsTabName: String(incomingGoogleSheets.productsTabName || "Products").trim() || "Products",
      ordersTabName: String(incomingGoogleSheets.ordersTabName || "Orders").trim() || "Orders",
      lastSyncedAt: existingGoogleSheets.lastSyncedAt || null,
      lastSyncStatus: existingGoogleSheets.lastSyncStatus || "",
      lastSyncError: existingGoogleSheets.lastSyncError || "",
      lastSyncStats: existingGoogleSheets.lastSyncStats || { products: 0, orders: 0 },
      lastConnectedAt: existingGoogleSheets.lastConnectedAt || null,
    },
  };
  if (!payload.storeName) {
    return res.status(400).json({ status: false, message: "Store name is required" });
  }
  if (payload.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.supportEmail)) {
    return res.status(400).json({ status: false, message: "Support email is invalid" });
  }
  if (payload.gstPercentage !== null && (!Number.isFinite(payload.gstPercentage) || payload.gstPercentage < 0)) {
    return res.status(400).json({ status: false, message: "GST percentage must be numeric and >= 0" });
  }
  if (payload.homepage.ctaProductId) {
    const productExists = await Products.exists({
      product_id: payload.homepage.ctaProductId,
      status: "published",
    });
    if (!productExists) {
      return res.status(400).json({ status: false, message: "CTA product must be published" });
    }
  }
  const settings = await StoreSetting.findOneAndUpdate(
    { key: "default" },
    { $set: payload, $setOnInsert: { key: "default" } },
    { upsert: true, new: true, runValidators: true }
  ).lean();
  clearCache("publicSettings");
  return res.json({ status: true, data: maskAdminSettings(settings) });
};

export const uploadTestimonialVideo = async (req, res) => {
  try {
    if (req.body?.uploadedVideo) {
      const uploaded = JSON.parse(req.body.uploadedVideo);
      const videoUrl = uploaded.url || "";
      return res.json({
        status: true,
        videoUrl,
        videoPublicId: uploaded.publicId || "",
        thumbnailUrl: uploaded.thumbnailUrl || buildCloudinaryVideoThumbnailUrl(videoUrl),
      });
    }
    if (!req.file?.buffer) {
      return res.status(400).json({ status: false, message: "Video file is required" });
    }
    const uploadRes = await uploadToCloudinary(
      req.file.buffer,
      `testimonial-video-${Date.now()}`,
      req.file.mimetype
    );
    const videoUrl = uploadRes.secure_url || uploadRes.url || "";
    return res.json({
      status: true,
      videoUrl,
      videoPublicId: uploadRes.public_id || "",
      thumbnailUrl: buildCloudinaryVideoThumbnailUrl(videoUrl),
    });
  } catch (error) {
    console.error("uploadTestimonialVideo error:", error);
    return res.status(500).json({ status: false, message: error.message || "Video upload failed" });
  }
};

export const uploadLogo = async (req, res) => {
  try {
    if (req.body?.uploadedLogo) {
      const uploaded = JSON.parse(req.body.uploadedLogo);
      const logoUrl = uploaded.url || "";
      if (!logoUrl) return res.status(400).json({ status: false, success: false, message: "Logo upload failed" });
      await StoreSetting.findOneAndUpdate(
        { key: "default" },
        { $set: { "seo.logoUrl": logoUrl }, $setOnInsert: { key: "default" } },
        { upsert: true, new: true }
      );
      return res.json({ status: true, success: true, logoUrl });
    }
    if (!req.file?.buffer) {
      return res.status(400).json({ status: false, success: false, message: "Logo file is required" });
    }
    const uploadRes = await uploadToCloudinary(
      req.file.buffer,
      `store-logo-${Date.now()}`,
      req.file.mimetype
    );
    const logoUrl = uploadRes.secure_url || uploadRes.url || "";
    if (!logoUrl) {
      return res.status(500).json({ status: false, success: false, message: "Logo upload failed" });
    }
    await StoreSetting.findOneAndUpdate(
      { key: "default" },
      { $set: { "seo.logoUrl": logoUrl }, $setOnInsert: { key: "default" } },
      { upsert: true, new: true }
    );
    return res.json({ status: true, success: true, logoUrl });
  } catch (error) {
    console.error("uploadLogo error:", error);
    return res.status(500).json({ status: false, success: false, message: error.message || "Logo upload failed" });
  }
};

export const uploadFavicon = async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ status: false, success: false, message: "Favicon file is required" });
    }
    const uploadRes = await uploadToCloudinary(
      req.file.buffer,
      `store-favicon-${Date.now()}`,
      req.file.mimetype
    );
    const faviconUrl = uploadRes.secure_url || uploadRes.url || "";
    if (!faviconUrl) {
      return res.status(500).json({ status: false, success: false, message: "Favicon upload failed" });
    }
    await StoreSetting.findOneAndUpdate(
      { key: "default" },
      { $set: { "seo.faviconUrl": faviconUrl }, $setOnInsert: { key: "default" } },
      { upsert: true, new: true }
    );
    clearCache("publicSettings");
    return res.json({ status: true, success: true, faviconUrl });
  } catch (error) {
    console.error("uploadFavicon error:", error);
    return res.status(500).json({ status: false, success: false, message: error.message || "Favicon upload failed" });
  }
};

export const testInstagram = async (_req, res) => {
  const result = await testInstagramConnection();
  return res.json({ status: true, data: result, message: "Instagram connection successful" });
};

export const syncInstagram = async (_req, res) => {
  const result = await syncInstagramReels();
  return res.json({ status: true, data: result, message: `Instagram reels synced: ${result.synced}` });
};

export const testGoogleSheets = async (_req, res) => {
  const result = await testGoogleSheetsConnection();
  return res.json({ status: true, data: result, message: "Google Sheets connection successful" });
};

export const syncGoogleSheets = async (_req, res) => {
  const result = await syncAllToGoogleSheets();
  return res.json({
    status: true,
    data: result,
    message: `Google Sheets synced: ${result.products} products, ${result.orders} orders`,
  });
};
