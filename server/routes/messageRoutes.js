import { Router } from "express";
import { listReplies } from "../controllers/messageController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/:id/replies", listReplies);

export default router;
