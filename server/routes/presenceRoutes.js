import { Router } from "express";
import { listOnline } from "../controllers/presenceController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/", listOnline);

export default router;
