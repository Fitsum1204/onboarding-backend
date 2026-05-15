import express from 'express';
import { 
  login,
   register,
  createAdminAccount,
   logout,
   refreshTokenHandler ,
   getSessions,
   logoutAllDevices,
   googleLogin,
   verifyEmail,
   forgotPassword,
   resetPassword,
   setup2FA,
   verifyAndEnable2FA,
   login2FA,
    disable2FA
} from '../controllers/authController.js';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';
import { validateRequest } from "../middleware/validateRequest.js";
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  loginTwoFaSchema,
  registerSchema,
  resetPasswordSchema,
  twoFaTokenSchema,
} from "../validators/authValidators.js";


const router = express.Router();



router.post("/register", validateRequest({ body: registerSchema }), register);
router.post(
  "/admin/create",
  authMiddleware,
  adminMiddleware,
  validateRequest({ body: registerSchema }),
  createAdminAccount
);
router.get("/verify-email/:token", verifyEmail);
router.post("/verify-email/:token", verifyEmail);
router.post("/login", validateRequest({ body: loginSchema }), login);
router.post("/logout",authMiddleware, logout);
router.post("/refresh", refreshTokenHandler);
router.post("/forgot-password", validateRequest({ body: forgotPasswordSchema }), forgotPassword);
router.post("/reset-password", validateRequest({ body: resetPasswordSchema }), resetPassword);
router.get("/sessions", authMiddleware, getSessions);
router.post("/logout-all", authMiddleware, logoutAllDevices);
router.get("/admin-only", authMiddleware, adminMiddleware, (req, res) => {
  res.json({ message: "Welcome Admin" });
});
router.post("/google/login", validateRequest({ body: googleLoginSchema }), googleLogin);
router.post("/2fa/setup", authMiddleware, setup2FA);
router.post("/2fa/verify", authMiddleware, validateRequest({ body: twoFaTokenSchema }), verifyAndEnable2FA);
router.post("/2fa/login", validateRequest({ body: loginTwoFaSchema }), login2FA);
router.post("/2fa/disable", authMiddleware, validateRequest({ body: twoFaTokenSchema }), disable2FA);
export default router;