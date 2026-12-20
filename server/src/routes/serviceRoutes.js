import { Router } from "express";
import {
  createService,
  deleteService,
  updateService,
} from "../controllers/serviceController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.post("/", requireAuth, requireRole("admin"), asyncHandler(createService));
router.put("/:id", requireAuth, requireRole("admin"), asyncHandler(updateService));
router.delete("/:id", requireAuth, requireRole("admin"), asyncHandler(deleteService));

export default router;
