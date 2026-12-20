import { Router } from "express";
import {
  cancelMyToken,
  generateToken,
  getMyTokens,
} from "../controllers/tokenController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/my", asyncHandler(getMyTokens));
router.post("/", asyncHandler(generateToken));
router.patch("/:id/cancel", asyncHandler(cancelMyToken));

export default router;
