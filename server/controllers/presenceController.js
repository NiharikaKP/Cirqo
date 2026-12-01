import { getWorkspace } from "../services/access.js";
import { isOnline } from "../services/presence.js";

// GET /api/presence?workspaceId=
export async function listOnline(req, res) {
  const workspace = await getWorkspace(req.query.workspaceId, req.userId);
  const ids = workspace.members.map((member) => member.userId.toString());
  res.json(ids.filter(isOnline));
}
