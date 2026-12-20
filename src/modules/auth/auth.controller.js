import * as authService from "./auth.service.js";
import ApiResponse from "../../common/utils/api-response.js";
import {
  setAuthCookies,
  clearAuthCookies,
} from "../../common/utils/cookies.util.js";

const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    ApiResponse.created(res, "Registration successfull", user);
  } catch (error) {
    next(error);
  }
};

const verifyficationEmail = async (req, res, next) => {
  try {
    await authService.verifyficationEmail(req.params.token);
    ApiResponse.ok(res, "email verified successfully");
  } catch (error) {
    next(error);
  }
};

const resendVerificationEmail = async (req, res, next) => {
  try {
    await authService.resendVerificationEmail(req.body.email);
    ApiResponse.ok(res, "verification email resent successfully");
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.login(
      req.body,
    );

    setAuthCookies(res, accessToken, refreshToken);
    ApiResponse.ok(res, "user login successfully", { user });
  } catch (error) {
    next(error);
  }
};

const profile = async (req, res, next) => {
  try {
    const user = await authService.profile(req.user.id);
    ApiResponse.ok(res, "user profile", user);
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.id);

    clearAuthCookies(res);
    ApiResponse.ok(res, "logout successfully");
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  const token = req.cookies?.refreshToken;
  try {
    const {
      user,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    } = await authService.refreshToken(token);

    setAuthCookies(res, newAccessToken, newRefreshToken);

    ApiResponse.ok(res, "tokens refreshed successfully", { user });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    await authService.forgotPassword(req.body.email);
    ApiResponse.ok(res, "reset your password");
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    await authService.resetPassword(req.params.token, req.body.password);
    ApiResponse.ok(res, "password reset successfully ");
  } catch (error) {
    next(error);
  }
};
export {
  register,
  verifyficationEmail,
  resendVerificationEmail,
  login,
  profile,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
};
