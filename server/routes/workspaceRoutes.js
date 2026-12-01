import { Router } from "express";
import {
  createChannel,
  createWorkspace,
  joinWorkspace,
  listChannels,
  listMembers,
  listWorkspaces,
  showWorkspace,
} from "../controllers/workspaceController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.post("/", createWorkspace);
router.get("/", listWorkspaces);
router.post("/join/:inviteCode", joinWorkspace);
router.get("/:id", showWorkspace);
router.get("/:id/members", listMembers);
router.get("/:id/channels", listChannels);
router.post("/:id/channels", createChannel);

export default router;
