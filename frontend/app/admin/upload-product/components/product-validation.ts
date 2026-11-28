import type { ProductFormState } from "./product-editor-types";
import type { VariantForm } from "./variant-utils";

export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PRODUCT_VIDEO_MAX_BYTES = 100 * 1024 * 1024;
export const PRODUCT_UPLOAD_MAX_BYTES = 150 * 1024 * 1024;
export const PRODUCT_UPLOAD_MAX_FILES = 40;

export const formatBytes = (bytes: number) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${bytes}B`;
};

export const validateProductDetails = (
  form: ProductFormState,
  description: string,
  highlights: Array<{ key: string; value: string }>,
  minHighlights: number,
  maxHighlights: number
) => {
  if (!form.name.trim()) return "Product name required.";
  if (!description.replace(/<[^>]+>/g, "").trim()) return "Description required.";
  const complete = highlights.filter((item) => item.key.trim() && item.value.trim());
  if (complete.length < minHighlights || complete.length > maxHighlights) {
    return `Enter ${minHighlights}-${maxHighlights} key highlights.`;
  }
  return "";
};

export const validateProductVariants = (variants: VariantForm[]) => {
  if (!variants.length) return "Add product media.";
  const variant = variants[0];
  const price = Number(variant.price);
  const discountedPrice = Number(variant.discountedPrice || variant.price);
  if (!Number.isFinite(price) || price <= 0) return "Price must be a positive number.";
  if (!Number.isFinite(discountedPrice) || discountedPrice <= 0) {
    return "Discounted price must be a positive number.";
  }
  if (discountedPrice > price) return "Selling price cannot exceed the listed price.";
  const imageCount = variant.imagesFiles.length + (variant.imagePreviews || []).length;
  if (imageCount < 1) {
    return "Product needs at least one image (maximum 10).";
  }
  if (imageCount > 10) {
    return "Maximum 10 images allowed.";
  }
  const stock = Number(variant.stock || 0);
  if (!Number.isInteger(stock) || stock < 0) {
    return "Stock must be a non-negative whole number.";
  }
  return "";
};

export const validateProductUploadSize = (variants: VariantForm[]) => {
  let totalBytes = 0;
  let totalFiles = 0;

  for (const variant of variants) {
    for (const image of variant.imagesFiles) {
      totalBytes += image.size;
      totalFiles += 1;
      if (!image.type.startsWith("image/")) {
        return `${image.name} is not a valid image file.`;
      }
      if (image.size > PRODUCT_IMAGE_MAX_BYTES) {
        return `${image.name} is ${formatBytes(image.size)}. Image limit is ${formatBytes(PRODUCT_IMAGE_MAX_BYTES)}.`;
      }
    }

    if (variant.videoFile) {
      totalBytes += variant.videoFile.size;
      totalFiles += 1;
      if (!variant.videoFile.type.startsWith("video/")) {
        return `${variant.videoFile.name} is not a valid video file.`;
      }
      if (variant.videoFile.size > PRODUCT_VIDEO_MAX_BYTES) {
        return `${variant.videoFile.name} is ${formatBytes(variant.videoFile.size)}. Video limit is ${formatBytes(PRODUCT_VIDEO_MAX_BYTES)}.`;
      }
    }
  }

  if (totalFiles > PRODUCT_UPLOAD_MAX_FILES) {
    return `Too many upload files. Maximum ${PRODUCT_UPLOAD_MAX_FILES} files are allowed.`;
  }

  if (totalBytes > PRODUCT_UPLOAD_MAX_BYTES) {
    return `Upload is ${formatBytes(totalBytes)}. Maximum total upload size is ${formatBytes(PRODUCT_UPLOAD_MAX_BYTES)}.`;
  }

  return "";
};
