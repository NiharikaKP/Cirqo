import mongoose from "mongoose";
import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { findMember, getWorkspace } from "../services/access.js";
import { embed } from "../services/ai.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";

const MAX_RESULTS = 20;
const MAX_QUERY = 200;
const EMBED_TIMEOUT = 10_000; // search must feel quick: after this we use keyword search instead
// Atlas gives every result a score from 0 to 1 (1 = same meaning). Measured with our Gemini model:
// unrelated messages score about 0.75–0.79, related ones 0.81 and more.
const MIN_SEMANTIC_SCORE = 0.8;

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

// Every channel the user may read in this workspace: public ones, private ones they're in,
// and their DMs with people of this workspace (the same DMs that GET /dms lists).
// Returns { ids, workspaceIds, names } where names maps a channel id to what the client shows.
async function findVisibleChannels(workspace, userId) {
  const channels = await Channel.find({
    $or: [
      { workspaceId: workspace._id, type: "public" },
      { workspaceId: workspace._id, type: "private", "members.userId": userId },
      { type: "dm", "members.userId": userId },
    ],
  }).select("name type workspaceId members.userId");

  const names = new Map();
  const dmPartners = new Map(); // DM id → the other person's id
  for (const channel of channels) {
    if (channel.type !== "dm") {
      names.set(channel._id.toString(), channel.name);
      continue;
    }
    const other = channel.members.find((member) => !member.userId.equals(userId))?.userId;
    if (other && findMember(workspace, other)) dmPartners.set(channel._id.toString(), other);
  }

  // A DM is called like the other person.
  const people = await User.find({ _id: { $in: [...dmPartners.values()] } }).select("name");
  for (const [dmId, otherId] of dmPartners) {
    names.set(dmId, people.find((person) => person._id.equals(otherId))?.name || "Deleted user");
  }

  const kept = channels.filter((channel) => names.has(channel._id.toString()));
  return {
    names,
    ids: kept.map((channel) => channel._id),
    // A DM keeps the workspace it was started in, which can be another one we share.
    workspaceIds: [...new Set(kept.map((channel) => channel.workspaceId.toString()))].map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
  };
}

// MongoDB's text index: finds words (and their forms: "deploy" also finds "deployed").
async function keywordSearch(q, visible) {
  const messages = await Message.find(
    { $text: { $search: q }, channelId: { $in: visible.ids }, deletedAt: null },
    { score: { $meta: "textScore" } }
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(MAX_RESULTS)
    .populate("senderId", "name");
  return messages.map((message) => toResult(message.toObject(), visible));
}

// Atlas Vector Search: turns the query into numbers and finds messages with a similar meaning,
// even when they share no words with it ("when is the deadline" → "submission is due Friday").
async function semanticSearch(q, visible) {
  const [vector] = await embed([q], EMBED_TIMEOUT);

  const messages = await Message.aggregate([
    {
      // Must be the first stage. The index can only filter on workspaceId (see CLAUDE.md),
      // so the exact channel check follows in $match.
      $vectorSearch: {
        index: "message_vector_index",
        path: "embedding",
        queryVector: vector,
        numCandidates: 200,
        limit: 50,
        filter: { workspaceId: { $in: visible.workspaceIds } },
      },
    },
    { $match: { channelId: { $in: visible.ids }, deletedAt: null } },
    { $limit: MAX_RESULTS },
    {
      $project: {
        text: 1,
        channelId: 1,
        senderId: 1,
        parentId: 1,
        createdAt: 1,
        score: { $meta: "vectorSearchScore" },
      },
    },
  ]);

  const relevant = messages.filter((message) => message.score >= MIN_SEMANTIC_SCORE);
  await Message.populate(relevant, { path: "senderId", select: "name" });
  return relevant.map((message) => toResult(message, visible));
}

// The shape from CLAUDE.md, plus parentId (extra) so the client can open the thread of a reply.
function toResult(message, visible) {
  const sender = message.senderId;
  return {
    _id: message._id,
    text: message.text,
    channelId: message.channelId,
    channelName: visible.names.get(message.channelId.toString()),
    parentId: message.parentId,
    sender: sender ? { _id: sender._id, name: sender.name } : { _id: null, name: "Deleted user" },
    createdAt: message.createdAt,
    score: Math.round(message.score * 1000) / 1000,
  };
}
