import { Router } from "express";
import jwt from "jsonwebtoken";
import {
  createOrganization,
  deleteOrganization,
  listOrganizationServices,
  listOrganizations,
  updateOrganization,
} from "../controllers/organizationController.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import {
  AUTH_COOKIE_NAME,
  getJwtSecret,
  requireAuth,
  requireRole,
} from "../middleware/auth.js";

const router = Router();

/**
 * Attaches req.user if a valid session cookie/token is present, without
 * blocking unauthenticated customers browsing organizations.
 */
async function attachOptionalUser(req, res, next) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const token =
      cookieToken ||
      (authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : null);
    if (!token) return next();
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub).lean();
    if (user) req.user = user;
  } catch {
    // Ignore expired/invalid token on public routes
  }
  return next();
}

router.get("/", attachOptionalUser, asyncHandler(listOrganizations));
router.get(
  "/:id/services",
  attachOptionalUser,
  asyncHandler(listOrganizationServices)
);

router.post("/", requireAuth, requireRole("admin"), asyncHandler(createOrganization));
router.put("/:id", requireAuth, requireRole("admin"), asyncHandler(updateOrganization));
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(deleteOrganization)
);

export default router;
