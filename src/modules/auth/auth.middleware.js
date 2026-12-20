import User from "./auth.model.js";
import ApiError from "../../common/utils/api-error.js";
import { verifyAccessToken } from "../../common/utils/jwt.utils.js";

const authenticate = async (req, res, next) => {
  try {
    let token = req.cookies?.accessToken;
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      throw ApiError.unauthorized("Not authenticated", "ACCESS_TOKEN_MISSING");
    }

    const decodedAccessToken = verifyAccessToken(token.trim());
    const user = await User.findById(decodedAccessToken.id);
    if (!user) throw ApiError.unauthorized("user no longer exists.");

    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
    };

    next();
  } catch (error) {
    next(
      error instanceof ApiError
        ? error
        : ApiError.unauthorized("Invalid token. Please log in again."),
    );
  }
};

const optionalProtect = async (req, res, next) => {
  try {
    let token = req.cookies?.accessToken;
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return next();
    }

    const decodedAccessToken = verifyAccessToken(token.trim());
    const currentUser = await User.findById(decodedAccessToken.id);

    if (currentUser) {
      req.user = currentUser;
    }

    next();
  } catch (error) {
    next(); // Proceed as guest if token is invalid
  }
};

export { authenticate, optionalProtect };
