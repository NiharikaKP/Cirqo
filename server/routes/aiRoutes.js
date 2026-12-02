import { Router } from "express";
import { channelSummary } from "../controllers/aiController.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/summary/:channelId", aiLimiter, channelSummary);

export default router;
