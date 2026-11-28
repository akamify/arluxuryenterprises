import { Router } from '../http/router.mjs';
import {
  loginWithGoogle,
  sendUserOtp,
  verifyUserOtp,
} from "../controller/auth.controller.js";

const router = Router();

router.post("/user/send-otp", sendUserOtp);
router.post("/user/verify-otp", verifyUserOtp);
router.post("/user/google", loginWithGoogle);

export { router };
export default router;
