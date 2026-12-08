import { Router } from "express";
import { channelSmartReplies, channelSummary } from "../controllers/aiController.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/summary/:channelId", aiLimiter, channelSummary);
router.get("/smart-replies/:channelId", aiLimiter, channelSmartReplies);

export default router;
