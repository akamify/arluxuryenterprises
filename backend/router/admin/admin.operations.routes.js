import { Router } from "express";
import {
  listPayments,
  listShipping,
} from "../../controllers/admin/operations.controller.js";
import { requireAdminPermission } from "../../middleware/adminPermission.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();
router.get("/shipping", requireAdminPermission("shipping.read"), asyncHandler(listShipping));
router.get("/payments", requireAdminPermission("payments.read"), asyncHandler(listPayments));
export default router;
