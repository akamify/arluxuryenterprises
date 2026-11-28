import Banner from "../../model/banner.model.js";
import Products from "../../model/product.model.js";
import { uploadToCloudinary, deleteFromCloudinary, extractPublicId } from "../../config/cloudinary.js";
import { clearCache, getOrSetCache } from "../../utils/cache.js";
const CACHE_TTL_LONG = Number(process.env.CACHE_TTL_LONG || 120000);
const MAX_TITLE_CHARS = 20;
const MAX_SUBTITLE_CHARS = 55;
const MAX_BADGE_CHARS = 30;

const sanitizeBannerText = (value, maxLength) => {
  if (value == null) return "";
  return String(value).trim().slice(0, maxLength);
};

export const validateBannerPayload = ({ imageUrl, targetUrl, width, height, mobileImageUrl }) => {
  if (!imageUrl || !targetUrl) {
    return "Image and target URL are required.";
  }
  const w = Number(width || 0);
  const h = Number(height || 0);
  if (w && h && w <= h) {
    return "Banner must be landscape (width should be greater than height).";
  }
  if (mobileImageUrl && !String(mobileImageUrl).trim()) {
    return "Mobile image URL cannot be empty.";
  }
  return null;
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

const getRequiredPublishedProduct = async (productId) => {
  const normalizedProductId = Number(productId);
  if (!Number.isFinite(normalizedProductId) || normalizedProductId <= 0) {
    return { error: "Select a published product for this banner." };
  }

  const product = await Products.findOne({
    product_id: normalizedProductId,
    status: "published",
  })
    .select("product_id name title slug price selling_price quantity product_image status")
    .lean();

  if (!product) {
    return { error: "Selected product must be published." };
  }

  return { product };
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

export const createBanner = async (req, res) => {
  try {
    const { imageUrl, targetUrl, title, subtitle, badgeText, productId, width, height, mobileImageUrl, mobileWidth, mobileHeight, order = 0, isActive = true } = req.body;
    const productResult = await getRequiredPublishedProduct(productId);
    if (productResult.error) {
      return res.status(400).json({ status: false, message: productResult.error });
    }
    const productTargetUrl = toProductPath(productResult.product);
    let resolvedImageUrl = imageUrl?.trim();
    let imagePublicId = "";
    let resolvedMobileImageUrl = String(mobileImageUrl || "").trim();
    let mobileImagePublicId = "";
    if (req.body.uploadedImage) {
      try {
        const uploaded = JSON.parse(req.body.uploadedImage);
        resolvedImageUrl = uploaded.url;
        imagePublicId = uploaded.publicId || "";
      } catch {
        return res.status(400).json({ status: false, message: "Invalid uploaded image." });
      }
    }
    if (req.body.uploadedMobileImage) {
      try {
        const uploaded = JSON.parse(req.body.uploadedMobileImage);
        resolvedMobileImageUrl = uploaded.url || "";
        mobileImagePublicId = uploaded.publicId || "";
      } catch {
        return res.status(400).json({ status: false, message: "Invalid uploaded mobile image." });
      }
    }
    if (req.file) {
      const uploadRes = await uploadToCloudinary(
        req.file.buffer,
        `banner-${Date.now()}-${req.file.originalname}`,
        req.file.mimetype
      );
      resolvedImageUrl = uploadRes.secure_url;
      imagePublicId = uploadRes.public_id;
    }
    const validationError = validateBannerPayload({
      imageUrl: resolvedImageUrl,
      targetUrl: productTargetUrl,
      width,
      height,
    });
    if (validationError) {
      return res.status(400).json({ status: false, message: validationError });
    }
    const banner = await Banner.create({
      title: sanitizeBannerText(title, MAX_TITLE_CHARS),
      subtitle: sanitizeBannerText(subtitle, MAX_SUBTITLE_CHARS),
      badgeText: sanitizeBannerText(badgeText, MAX_BADGE_CHARS),
      productId: Number(productResult.product.product_id),
      imageUrl: resolvedImageUrl.trim(),
      imagePublicId,
      mobileImageUrl: resolvedMobileImageUrl,
      mobileImagePublicId,
      targetUrl: productTargetUrl,
      width: width ? Number(width) : 1600,
      height: height ? Number(height) : 560,
      mobileWidth: mobileWidth ? Number(mobileWidth) : 800,
      mobileHeight: mobileHeight ? Number(mobileHeight) : 450,
      order: Number(order) || 0,
      isActive,
    });
    clearCache("publicBanners");
    res.status(201).json({ status: true, banner });
  } catch (error) {
    console.error("createBanner error:", error);
    res.status(500).json({ status: false, message: "Server error", error: error.message });
  }
};
export const getBannersAdmin = async (_req, res) => {
  try {
    const banners = await Banner.find().sort({ order: 1, createdAt: -1 });
    res.status(200).json({ status: true, banners });
  } catch (error) {
    res.status(500).json({ status: false, message: "Server error", error: error.message });
  }
};

export const getBannerProductOptions = async (_req, res) => {
  try {
    const products = await Products.find({ status: "published" })
      .select("product_id name title slug price selling_price status")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    res.status(200).json({ status: true, data: products });
  } catch (error) {
    res.status(500).json({ status: false, message: "Server error", error: error.message });
  }
};

export const getBannersPublic = async (_req, res) => {
  try {
    const payload = await getOrSetCache("publicBanners", async () => {
      const banners = await Banner.find({ isActive: true })
        .sort({ order: 1, createdAt: -1 })
        .limit(10)
        .lean();
      const productIds = [...new Set(banners.map((banner) => Number(banner.productId)).filter(Boolean))];
      const products = productIds.length
        ? await Products.find({ product_id: { $in: productIds }, status: "published" })
          .select("product_id name title slug price selling_price quantity product_image status")
          .lean()
        : [];
      const productMap = new Map(products.map((product) => [Number(product.product_id), product]));
      return {
        status: true,
        banners: banners
          .map((banner) => {
            const product = productMap.get(Number(banner.productId));
            if (!product) return null;
            return {
              ...banner,
              product: toPublicProduct(product),
              targetUrl: toProductPath(product),
            };
          })
          .filter(Boolean),
      };
    }, CACHE_TTL_LONG);
    res.status(200).json(payload);
  } catch (error) {
    res.status(500).json({ status: false, message: "Server error", error: error.message });
  }
};
export const updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const existing = await Banner.findById(id);
    if (!existing) return res.status(404).json({ status: false, message: "Banner not found" });
    const nextProductId = payload.productId !== undefined ? payload.productId : existing.productId;
    const productResult = await getRequiredPublishedProduct(nextProductId);
    if (productResult.error) {
      return res.status(400).json({ status: false, message: productResult.error });
    }
    const productTargetUrl = toProductPath(productResult.product);
    let newImageUrl = payload.imageUrl ? payload.imageUrl.trim() : existing.imageUrl;
    let newPublicId = existing.imagePublicId;
    let newMobileImageUrl = payload.mobileImageUrl !== undefined
      ? String(payload.mobileImageUrl || "").trim()
      : existing.mobileImageUrl || "";
    let newMobilePublicId = existing.mobileImagePublicId || "";
    if (payload.uploadedImage) {
      try {
        const uploaded = JSON.parse(payload.uploadedImage);
        newImageUrl = uploaded.url;
        newPublicId = uploaded.publicId || "";
      } catch {
        return res.status(400).json({ status: false, message: "Invalid uploaded image." });
      }
    }
    if (payload.uploadedMobileImage) {
      try {
        const uploaded = JSON.parse(payload.uploadedMobileImage);
        newMobileImageUrl = uploaded.url || "";
        newMobilePublicId = uploaded.publicId || "";
      } catch {
        return res.status(400).json({ status: false, message: "Invalid uploaded mobile image." });
      }
    }
    if (req.file) {
      const uploadRes = await uploadToCloudinary(
        req.file.buffer,
        `banner-${Date.now()}-${req.file.originalname}`,
        req.file.mimetype
      );
      newImageUrl = uploadRes.secure_url;
      newPublicId = uploadRes.public_id;
      if (existing.imagePublicId) {
        deleteFromCloudinary(existing.imagePublicId);
      } else if (existing.imageUrl) {
        const pid = extractPublicId(existing.imageUrl);
        if (pid) deleteFromCloudinary(pid);
      }
    }
    const merged = {
      title: payload.title !== undefined ? sanitizeBannerText(payload.title, MAX_TITLE_CHARS) : existing.title,
      subtitle: payload.subtitle !== undefined ? sanitizeBannerText(payload.subtitle, MAX_SUBTITLE_CHARS) : existing.subtitle || "",
      badgeText: payload.badgeText !== undefined ? sanitizeBannerText(payload.badgeText, MAX_BADGE_CHARS) : existing.badgeText || "",
      productId: Number(productResult.product.product_id),
      imageUrl: newImageUrl,
      imagePublicId: newPublicId,
      mobileImageUrl: newMobileImageUrl,
      mobileImagePublicId: newMobilePublicId,
      targetUrl: productTargetUrl,
      width: payload.width ? Number(payload.width) : existing.width || 1600,
      height: payload.height ? Number(payload.height) : existing.height || 560,
      mobileWidth: payload.mobileWidth ? Number(payload.mobileWidth) : existing.mobileWidth || 800,
      mobileHeight: payload.mobileHeight ? Number(payload.mobileHeight) : existing.mobileHeight || 450,
      order: payload.order != null ? Number(payload.order) : existing.order || 0,
      isActive: payload.isActive !== undefined ? payload.isActive : existing.isActive,
    };
    const validationError = validateBannerPayload(merged);
    if (validationError) {
      return res.status(400).json({ status: false, message: validationError });
    }
    const updated = await Banner.findByIdAndUpdate(id, merged, { returnDocument: "after" });
    if (!updated) return res.status(404).json({ status: false, message: "Banner not found" });
    clearCache("publicBanners");
    res.status(200).json({ status: true, banner: updated });
  } catch (error) {
    res.status(500).json({ status: false, message: "Server error", error: error.message });
  }
};
export const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Banner.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ status: false, message: "Banner not found" });
    if (deleted.imagePublicId) {
      deleteFromCloudinary(deleted.imagePublicId);
    } else if (deleted.imageUrl) {
      const pid = extractPublicId(deleted.imageUrl);
      if (pid) deleteFromCloudinary(pid);
    }
    if (deleted.mobileImagePublicId) {
      deleteFromCloudinary(deleted.mobileImagePublicId);
    }
    clearCache("publicBanners");
    res.status(200).json({ status: true, message: "Banner deleted" });
  } catch (error) {
    res.status(500).json({ status: false, message: "Server error", error: error.message });
  }
};
