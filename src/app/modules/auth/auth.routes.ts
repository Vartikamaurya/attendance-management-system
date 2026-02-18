import { Router } from "express";
import { AuthController } from "./auth.controller";
import {
  registerValidationSchema,
  loginValidationSchema,
  refreshTokenValidationSchema,
  changePasswordValidationSchema,
} from "./auth.validation";
import { validateRequest } from "../../middleware/auth.middleware";
import { verifyToken } from "../../middleware/jwtAuth.middleware";
import UserModel from "../user/user.model";

const router = Router();

/* ============================= */
/*       PUBLIC ROUTES           */
/* ============================= */

// Health check
router.get("/check", (_req, res) => res.send("Auth API working ✅"));

// DEBUG: Check all users in database (REMOVE IN PRODUCTION!)
router.get("/debug/users", async (_req, res) => {
  try {
    const users = await UserModel.find({}).select("name email role isActive isDeleted").lean();
    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Register - Signup new user
router.post(
  "/register",
  validateRequest(registerValidationSchema),
  AuthController.register
);

// Login
router.post(
  "/login",
  validateRequest(loginValidationSchema),
  AuthController.login
);

// Refresh Token
router.post(
  "/refresh-token",
  validateRequest(refreshTokenValidationSchema),
  AuthController.refreshToken
);

/* ============================= */
/*     PROTECTED ROUTES          */
/* ============================= */

// Get current logged in user
router.get(
  "/me",
  verifyToken,
  AuthController.getMe
);

// Change Password
router.post(
  "/change-password",
  verifyToken,
  validateRequest(changePasswordValidationSchema),
  AuthController.changePassword
);

// Logout
router.post(
  "/logout",
  verifyToken,
  AuthController.logout
);

export default router;
