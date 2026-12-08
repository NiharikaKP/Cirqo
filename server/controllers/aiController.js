import Message from "../models/Message.js";
import { getChannel } from "../services/access.js";
import { smartReplies, summarize } from "../services/ai.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";

const DAY = 24 * 60 * 60 * 1000;
const MAX_MESSAGES = 200; // the newest ones, if more were sent. Keeps the prompt small and fast.
const NOTHING_NEW = "Nothing new here. You're all caught up."; // same sentence as the AI service
const REPLY_CONTEXT = 15; // smart replies look at this many of the newest top-level messages

// GET /api/ai/summary/:channelId?since=<ISO date> → { summary, count }
export async function channelSummary(req, res) {
  const channel = await getChannel(req.params.channelId, req.userId);
  const since = parseSince(req.query.since);

  // Threads are included: decisions are often made in the replies.
  const messages = await Message.find({ channelId: channel._id, deletedAt: null, createdAt: { $gt: since } })
    .sort({ _id: -1 })
    .limit(MAX_MESSAGES)
    .select("senderId text attachments parentId createdAt")
    .populate("senderId", "name");

  // Nothing to read: answer right away instead of asking Gemini.
  if (messages.length === 0) return res.json({ summary: NOTHING_NEW, count: 0 });

  const title = channel.type === "dm" ? "a direct message" : `#${channel.name}`;
  const summary = await summarize(title, messages.reverse().map(toAiMessage));
  res.json({ summary, count: messages.length });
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

  const title = channel.type === "dm" ? "a direct message" : `#${channel.name}`;
  const replies = await smartReplies(title, req.user.name, messages.reverse().map(toAiMessage));
  res.json({ replies });
}

// No date = the last 24 hours.
function parseSince(value) {
  if (value === undefined) return new Date(Date.now() - DAY);
  const date = new Date(asText(value));
  if (Number.isNaN(date.getTime())) throw new HttpError(400, "since must be a date, e.g. 2026-12-01T09:00:00Z");
  return date;
}

// The shape the AI service expects: { sender, text, time }
function toAiMessage(message) {
  const names = message.attachments.map((file) => file.name).join(", ");
  let text = message.text || `[shared files: ${names}]`;
  if (message.parentId) text = `(thread reply) ${text}`;

  return {
    sender: message.senderId?.name || "Deleted user",
    text,
    time: message.createdAt.toISOString().slice(0, 16).replace("T", " ") + " UTC",
  };
}
