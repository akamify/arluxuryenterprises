import { adminApi } from "../../lib/adminApi";
import { uploadAdminMedia } from "../../lib/cloudinaryUpload";
import type { VariantForm } from "./variant-utils";
import type { EditProduct, ProductFormState } from "./product-editor-types";

type SubmitInput = {
  product?: EditProduct | null;
  draftIdOverride?: number | null;
  form: ProductFormState;
  categoryId: string;
  status: "draft" | "published";
  activeStep: number;
  description: string;
  highlights: Array<{ key: string; value: string }>;
  variants: VariantForm[];
  omitNewFiles?: boolean;
  onUploadProgress?: (progress: number) => void;
};

type UploadedMedia = { url: string; publicId: string };

const uploadProductMedia = async (
  files: File[],
  onUploadProgress?: (progress: number) => void,
): Promise<UploadedMedia[]> => {
  if (!files.length) return [];

  const progressByFile = new Array(files.length).fill(0);
  const emitProgress = () => {
    const total = progressByFile.reduce((sum, value) => sum + value, 0);
    onUploadProgress?.(Math.round(total / files.length));
  };

  return Promise.all(
    files.map((file, index) =>
      uploadAdminMedia(file, "products", {
        onProgress: (progress) => {
          progressByFile[index] = progress;
          emitProgress();
        },
      }),
    ),
  );
};

export async function submitProduct({
  product,
  draftIdOverride,
  form,
  categoryId,
  status,
  activeStep,
  description,
  highlights,
  variants,
  omitNewFiles = false,
  onUploadProgress,
}: SubmitInput) {
  const fd = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (key !== "sku") fd.append(key, value || "");
  });
  const sku = form.sku.trim().toUpperCase();
  fd.append("sku", sku);
  fd.append("categoryId", categoryId);
  fd.append("status", status);
  fd.append(
    "draft_stage",
    status === "published" ? "complete" : ["category", "details", "variants"][activeStep - 1]
  );
  fd.append("description", description);
  fd.append("key_highlights", JSON.stringify(highlights.filter((item) => item.key && item.value)));

  const primary = variants[0];
  fd.set("price", String(Number(primary?.price || form.price) || 0));
  fd.set("selling_price", String(Number(primary?.discountedPrice || form.selling_price || primary?.price) || 0));
  fd.set("quantity", String(Number(primary?.stock || form.quantity) || 0));
  if (product?.product_id && Number.isInteger(product.quantity)) fd.set("expectedQuantity", String(product.quantity));
  fd.append("colorVariants", JSON.stringify([]));
  if (!omitNewFiles && primary) {
    const mediaFiles = [...primary.imagesFiles, ...(primary.videoFile ? [primary.videoFile] : [])];
    const uploadedMedia = await uploadProductMedia(mediaFiles, onUploadProgress);
    const uploadedImages = uploadedMedia.slice(0, primary.imagesFiles.length);
    const uploadedVideo = primary.videoFile ? uploadedMedia[primary.imagesFiles.length] || null : null;
    fd.append("uploadedImages", JSON.stringify(uploadedImages));
    if (uploadedVideo) fd.append("uploadedVideo", JSON.stringify(uploadedVideo));
  } else {
    onUploadProgress?.(0);
  }

  let path = "/products";
  let method: "POST" | "PATCH" = "POST";
  if (draftIdOverride) {
    path = `/products/drafts/${draftIdOverride}`;
    method = "PATCH";
  } else if (product?.draft_id) {
    path = `/products/drafts/${product.draft_id}`;
    method = "PATCH";
  } else if (!product && status === "draft") {
    path = "/products/drafts";
  } else if (product?.product_id) {
    path = `/products/${product.product_id}`;
    method = "PATCH";
  }
  return adminApi.request<{
    status?: boolean;
    draft?: { draft_id?: number };
    product?: { product_id?: number; draft_id?: number };
  }>(path, { method, body: fd });
}
