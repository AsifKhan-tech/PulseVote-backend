import crypto from "node:crypto";

import User from "./auth.model.js";
import ApiError from "../../common/utils/api-error.js";
import {
  generateAccessToken,
  generateResetToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../../common/utils/jwt.utils.js";
import {
  sendResetPasswordEmail,
  sendVerificationEmail,
} from "../../common/utils/email.util.js";

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict("Email already exists");

  const { rawToken, hashedToken } = generateResetToken();

  const user = await User.create({
    name,
    email,
    password,
    verificationToken: hashedToken,
    verificationExpiry: Date.now() + 24 * 60 * 60 * 1000,
  });

  try {
    await sendVerificationEmail(email, rawToken);
  } catch (error) {
    console.error("Register user error: ", error);

    await User.findByIdAndDelete(user._id);
    throw ApiError.internal(
      "Failed to send verification email. Please try again",
    );
  }

  const userObject = user.toObject();
  delete userObject.password;
  delete userObject.verificationToken;

  return userObject;
};

const verifyficationEmail = async (token) => {
  if (typeof token !== "string" || !token.trim()) {
    throw ApiError.badRequest("Invalid token");
  }

  const userHashedToken = hashToken(token.trim());

  const user = await User.findOneAndUpdate(
    {
      verificationToken: userHashedToken,
      verificationExpiry: { $gt: new Date() },
    },

    {
      $set: { isVerified: true },
      $unset: { verificationToken: 1, verificationExpiry: 1 },
    },

    { new: true },
  ).select("+verificationToken +verificationExpiry");

  if (!user) throw ApiError.badRequest("Invalid or expired token");

  return { message: "Email verified successfully", user };
};

const resendVerificationEmail = async (email) => {
  const user = await User.findOne({ email }).select(
    "+verificationToken +verificationExpiry",
  );
  if (!user) throw ApiError.notFound("Account not found");

  if (user.isVerified)
    throw ApiError.badRequest("Email is verified. Please login");

  const { rawToken, hashedToken } = generateResetToken();

  user.verificationToken = hashedToken;
  user.verificationExpiry = Date.now() + 24 * 60 * 60 * 1000;

  await user.save({ validateBeforeSave: false });

  try {
    await sendVerificationEmail(email, rawToken);
  } catch (error) {
    console.error("Resned verification", error);
    throw ApiError.internal(
      "Failed to send verification email. Please try again!",
    );
  }
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user) throw ApiError.unauthorized("Invalid email or password");

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw ApiError.unauthorized("Invalid email or password");

  if (!user.isVerified)
    throw ApiError.forbidden("please verify your email before login");

  const accessToken = generateAccessToken({ id: user._id, email: user.email });
  const refreshToken = generateRefreshToken({
    id: user._id,
    email: user.email,
  });

  user.refreshToken = hashToken(refreshToken);

  await user.save({ validateBeforeSave: false });

  const safeUser = {
    id: user._id,
    name: user.name,
    email: user.email,
    isEmailVerified: user.isVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  // const userObject = user.toObject();

  // delete userObject.password;
  // delete userObject.refreshToken;

  return {
    user: safeUser,
    accessToken,
    refreshToken,
  };
};

const profile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound("User not found");
  return user;
};

const logout = async (userId) => {
  await User.findByIdAndUpdate(userId, { $unset: { refreshToken: 1 } });
};

const refreshToken = async (token) => {
  if (typeof token !== "string" || !token.trim()) {
    throw ApiError.unauthorized(
      "Refresh token missing",
      "REFRESH_TOKEN_MISSING",
    );
  }

  const decodeRefreshToken = verifyRefreshToken(token.trim());

  const user = await User.findById(decodeRefreshToken.id).select(
    "+refreshToken",
  );

  if (!user)
    throw ApiError.unauthorized(
      "Invalid refresh token",
      "INVALID_REFRESH_TOKEN",
    );

  if (user.refreshToken !== hashToken(token.trim())) {
    throw ApiError.unauthorized(
      "Invalid refresh token",
      "INVALID_REFRESH_TOKEN",
    );
  }

  const newAccessToken = generateAccessToken({
    id: user._id,
    email: user.email,
  });

  const newRefreshToken = generateRefreshToken({
    id: user._id,
    email: user.email,
  });

  user.refreshToken = hashToken(newRefreshToken);
  await user.save({ validateBeforeSave: false });

  const userObject = user.toObject();
  delete userObject.refreshToken;
  delete userObject.password;

  return {
    user: userObject,
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) return;

  const { rawToken, hashedToken } = generateResetToken();
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpiry = Date.now() + 15 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  try {
    await sendResetPasswordEmail(email, rawToken);
  } catch (error) {
    console.error("forgot password", error);
    throw ApiError.internal("failed to send password reset email");
  }
};

const resetPassword = async (token, newPassword) => {
  if (typeof token !== "string" || !token.trim()) {
    throw ApiError.badRequest("Invalid token");
  }

  const hashedToken = hashToken(token.trim());
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) throw ApiError.badRequest("Invalid reset token");

  user.password = newPassword;

  user.resetPasswordToken = null;
  user.resetPasswordExpiry = null;
  user.refreshToken = null;

  await user.save();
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
