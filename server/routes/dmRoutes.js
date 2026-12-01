import { Router } from "express";
import { listDms, openDm } from "../controllers/dmController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.post("/", openDm);
router.get("/", listDms);

export default router;
