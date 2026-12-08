// Finding messages: keyword search (MongoDB text index) and semantic search (Atlas Vector Search).
// Used by GET /api/search and by the /ask command.
import mongoose from "mongoose";
import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { findMember } from "./access.js";
import { embed } from "./ai.js";

const MAX_RESULTS = 20;
const EMBED_TIMEOUT = 10_000; // search must feel quick: after this we use keyword search instead
// Atlas gives every result a score from 0 to 1 (1 = same meaning). Measured with our Gemini model:
// unrelated messages score about 0.75–0.79, related ones 0.81 and more.
const MIN_SEMANTIC_SCORE = 0.8;

// Every channel the user may read in this workspace: public ones, private ones they're in,
// and their DMs with people of this workspace (the same DMs that GET /dms lists).
// Returns { ids, workspaceIds, names } where names maps a channel id to what the client shows.
export async function findVisibleChannels(workspace, userId) {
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
    dmIds: new Set(dmPartners.keys()), // so /ask can call them "DM with <name>"
    ids: kept.map((channel) => channel._id),
    // A DM keeps the workspace it was started in, which can be another one we share.
    workspaceIds: [...new Set(kept.map((channel) => channel.workspaceId.toString()))].map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
  };
}

// MongoDB's text index: finds words (and their forms: "deploy" also finds "deployed").
export async function keywordSearch(q, visible) {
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
// limit and minScore can be changed by the caller (/ask wants fewer, less strict results).
export async function semanticSearch(q, visible, { limit = MAX_RESULTS, minScore = MIN_SEMANTIC_SCORE } = {}) {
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
    { $limit: limit },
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

  const relevant = messages.filter((message) => message.score >= minScore);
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
