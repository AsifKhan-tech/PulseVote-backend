import { Router } from "express";

import * as authController from "./auth.controller.js";
import validate from "../../common/middleware/validate.middleware.js";

import RegisterDto from "./dto/register.dto.js";
import LoginDto from "./dto/login.dto.js";
import ForgotPasswordDto from "./dto/forgotPassword.dto.js";
import ResetPasswordDto from "./dto/resetPassword.dto.js";

import { authenticate } from "./auth.middleware.js";

const router = Router();

router.post("/register", validate(RegisterDto), authController.register);

router.get("/verify-email/:token", authController.verifyficationEmail);

router.post(
  "/resend-verification",
  validate(ForgotPasswordDto),
  authController.resendVerificationEmail,
);

router.post("/login", validate(LoginDto), authController.login);

router.get("/profile", authenticate, authController.profile);

router.post("/logout", authenticate, authController.logout);

router.post("/refresh-token", authController.refreshToken);

router.post(
  "/forgot-password",
  validate(ForgotPasswordDto),
  authController.forgotPassword,
);

router.put(
  "/reset-password/:token",
  validate(ResetPasswordDto),
  authController.resetPassword,
);

export default router;
