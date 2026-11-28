import { Router } from '../../http/router.mjs';
import {
  createFaq,
  createVideoTestimonial,
  deleteFaq,
  deleteVideoTestimonial,
  getProductDetailContent,
  getSettings,
  listFaqs,
  listSettingsProductOptions,
  listVideoTestimonials,
  syncGoogleSheets,
  syncInstagram,
  testGoogleSheets,
  testInstagram,
  updateFaq,
  updateProductDetailContent,
  updateVideoTestimonial,
  updateSettings,
  uploadLogo,
  uploadFavicon,
  uploadTestimonialVideo,
} from "../../controllers/admin/settings.controller.js";
import { auditAdminAction } from "../../middleware/adminAudit.middleware.js";
import { requireAdminPermission } from "../../middleware/adminPermission.middleware.js";
import { faviconUpload, logoUpload, productUpload } from "../../middleware/multer.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();
router.get("/", requireAdminPermission("settings.manage"), asyncHandler(getSettings));
router.get("/product-options", requireAdminPermission("settings.manage"), asyncHandler(listSettingsProductOptions));
router.get("/product-detail-content", requireAdminPermission("product-content.manage"), asyncHandler(getProductDetailContent));
router.put(
  "/product-detail-content",
  requireAdminPermission("product-content.manage"),
  auditAdminAction("PRODUCT_DETAIL_CONTENT_UPDATED", "SETTINGS", () => "default"),
  asyncHandler(updateProductDetailContent)
);
router.get("/faqs", requireAdminPermission("faqs.manage"), asyncHandler(listFaqs));
router.post("/faqs", requireAdminPermission("faqs.manage"), asyncHandler(createFaq));
router.patch("/faqs/:id", requireAdminPermission("faqs.manage"), asyncHandler(updateFaq));
router.delete("/faqs/:id", requireAdminPermission("faqs.manage"), asyncHandler(deleteFaq));
router.post(
  "/logo",
  requireAdminPermission("settings.manage"),
  logoUpload.single("logo"),
  asyncHandler(uploadLogo)
);
router.post(
  "/favicon",
  requireAdminPermission("settings.manage"),
  faviconUpload.single("favicon"),
  asyncHandler(uploadFavicon)
);
router.post("/instagram/test", requireAdminPermission("settings.manage"), asyncHandler(testInstagram));
router.post("/instagram/sync", requireAdminPermission("settings.manage"), asyncHandler(syncInstagram));
router.post("/google-sheets/test", requireAdminPermission("settings.manage"), asyncHandler(testGoogleSheets));
router.post("/google-sheets/sync", requireAdminPermission("settings.manage"), asyncHandler(syncGoogleSheets));
router.post(
  "/testimonials/video",
  requireAdminPermission("settings.manage"),
  productUpload.single("video"),
  asyncHandler(uploadTestimonialVideo)
);
router.get("/video-testimonials", requireAdminPermission("settings.manage"), asyncHandler(listVideoTestimonials));
router.post("/video-testimonials", requireAdminPermission("settings.manage"), asyncHandler(createVideoTestimonial));
router.patch("/video-testimonials/:id", requireAdminPermission("settings.manage"), asyncHandler(updateVideoTestimonial));
router.delete("/video-testimonials/:id", requireAdminPermission("settings.manage"), asyncHandler(deleteVideoTestimonial));
router.put(
  "/",
  requireAdminPermission("settings.manage"),
  auditAdminAction("SETTINGS_UPDATED", "SETTINGS", () => "default"),
  asyncHandler(updateSettings)
);
export default router;
