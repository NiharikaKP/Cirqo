import { getWorkspace } from "../services/access.js";
import { findVisibleChannels, keywordSearch, semanticSearch } from "../services/search.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";

const MAX_QUERY = 200;

// GET /api/search?q=&workspaceId=&mode=semantic|keyword
export async function search(req, res) {
  const q = asText(req.query.q).trim();
  if (q.length < 1 || q.length > MAX_QUERY) throw new HttpError(400, `Search for 1 to ${MAX_QUERY} characters`);

  const mode = req.query.mode ?? "semantic";
  if (mode !== "semantic" && mode !== "keyword") throw new HttpError(400, "mode must be semantic or keyword");

  const workspace = await getWorkspace(req.query.workspaceId, req.userId);
  const visible = await findVisibleChannels(workspace, req.userId);

  if (mode === "keyword") return res.json({ results: await keywordSearch(q, visible) });

  // Semantic search needs the AI service and the Atlas vector index. If either is missing,
  // or nothing comes back, we still show keyword results and tell the client (fallback: true).
  try {
    const results = await semanticSearch(q, visible);
    if (results.length > 0) return res.json({ results });
  } catch (err) {
    console.error("Semantic search failed, using keyword search:", err.message);
  }
  res.json({ results: await keywordSearch(q, visible), fallback: true });
}
