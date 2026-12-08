import { Router } from "express";
import { googleSignIn, register, login, me } from "../controllers/authController.js";
import requireAuth from "../middleware/requireAuth.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleSignIn);
router.get("/me", requireAuth, me);

export default router;
