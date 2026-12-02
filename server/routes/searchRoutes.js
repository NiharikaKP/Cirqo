import { Router } from "express";
import { search } from "../controllers/searchController.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/", aiLimiter, search);

export default router;
