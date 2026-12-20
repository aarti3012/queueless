import { Router } from "express";
import {
  callNextToken,
  getDailyStats,
  getQueue,
  updateTokenStatus,
} from "../controllers/staffController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireRole("staff", "admin"));

router.get("/stats", asyncHandler(getDailyStats));
router.get("/queue", asyncHandler(getQueue));
router.post("/queue/call-next", asyncHandler(callNextToken));
router.patch("/tokens/:id/status", asyncHandler(updateTokenStatus));

export default router;
