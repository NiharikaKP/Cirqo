import Message from "../models/Message.js";
import { getChannel } from "../services/access.js";
import { smartReplies } from "../services/ai.js";
import { aiChannelName, summarizeChannel, toAiMessage } from "../services/summaries.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";

const DAY = 24 * 60 * 60 * 1000;
const REPLY_CONTEXT = 15; // smart replies look at this many of the newest top-level messages

// GET /api/ai/summary/:channelId?since=<ISO date> → { summary, count }
export async function channelSummary(req, res) {
  const channel = await getChannel(req.params.channelId, req.userId);
  res.json(await summarizeChannel(channel, parseSince(req.query.since)));
}

// GET /api/ai/smart-replies/:channelId → { replies: [up to 3 strings] }
// Suggestions for answering the newest message. Empty when the newest message is my own.
export async function channelSmartReplies(req, res) {
  const channel = await getChannel(req.params.channelId, req.userId);

  const messages = await Message.find({ channelId: channel._id, parentId: null, deletedAt: null })
    .sort({ _id: -1 })
    .limit(REPLY_CONTEXT)
    .select("senderId text attachments parentId createdAt")
    .populate("senderId", "name");

  const newest = messages[0];
  // Nothing to answer, or I wrote the last message: no AI call needed.
  if (!newest || !newest.senderId || newest.senderId._id.equals(req.userId)) return res.json({ replies: [] });

  const replies = await smartReplies(aiChannelName(channel), req.user.name, messages.reverse().map(toAiMessage));
  res.json({ replies });
}

// No date = the last 24 hours.
function parseSince(value) {
  if (value === undefined) return new Date(Date.now() - DAY);
  const date = new Date(asText(value));
  if (Number.isNaN(date.getTime())) throw new HttpError(400, "since must be a date, e.g. 2026-12-01T09:00:00Z");
  return date;
}
