import { Router } from "express";
import { receiveWebhook } from "../controllers/webhookController.js";
import { hookLimiter } from "../middleware/rateLimit.js";

// No requireAuth: the secret token in the URL is the proof.
const router = Router();

router.post("/:token", hookLimiter, receiveWebhook);

export default router;
