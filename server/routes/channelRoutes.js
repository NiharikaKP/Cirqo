import { Router } from "express";
import {
  addMember,
  joinChannel,
  leaveChannel,
  listMessages,
  postMessage,
} from "../controllers/channelController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.post("/:id/join", joinChannel);
router.post("/:id/leave", leaveChannel);
router.post("/:id/members", addMember);
router.get("/:id/messages", listMessages);
router.post("/:id/messages", postMessage);

export default router;
