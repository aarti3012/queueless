import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { HttpError } from "../utils/validators.js";

export const AUTH_COOKIE_NAME = "queueless_token";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET must be configured in server/.env (min 16 chars).");
  }
  return secret;
}

export function setAuthCookie(res, user) {
  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function requireAuth(req, res, next) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null;
    const token = cookieToken || bearerToken;

    if (!token) {
      throw new HttpError(401, "Please log in to continue.");
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      throw new HttpError(401, "Session expired or invalid. Please log in again.");
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user) {
      throw new HttpError(401, "Account not found. Please log in again.");
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HttpError(401, "Authentication required."));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new HttpError(403, "You do not have permission to perform this action.")
      );
    }
    return next();
  };
}
