import { Router } from '../../http/router.mjs';
import {
  listPayments,
  recordCodPayment,
  listShipping,
} from "../../controllers/admin/operations.controller.js";
import { requireAdminPermission } from "../../middleware/adminPermission.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();
router.get("/shipping", requireAdminPermission("shipping.read"), asyncHandler(listShipping));
router.get("/payments", requireAdminPermission("payments.read"), asyncHandler(listPayments));
router.post("/payments/:id/collect", requireAdminPermission("payments.manage"), asyncHandler(recordCodPayment));
export default router;
