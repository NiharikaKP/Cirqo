// Catch me up, used by GET /api/ai/summary/:channelId and by the /summarize command.
import Message from "../models/Message.js";
import { summarize } from "./ai.js";

const MAX_MESSAGES = 200; // the newest ones, if more were sent. Keeps the prompt small and fast.
export const NOTHING_NEW = "Nothing new here. You're all caught up."; // same sentence as the AI service

// Returns { summary, count } for the messages of the channel sent after `since`.
export async function summarizeChannel(channel, since) {
  // Threads are included: decisions are often made in the replies.
  const messages = await Message.find({ channelId: channel._id, deletedAt: null, createdAt: { $gt: since } })
    .sort({ _id: -1 })
    .limit(MAX_MESSAGES)
    .select("senderId text attachments parentId createdAt")
    .populate("senderId", "name");

  // Nothing to read: answer right away instead of asking Gemini.
  if (messages.length === 0) return { summary: NOTHING_NEW, count: 0 };

  const summary = await summarize(aiChannelName(channel), messages.reverse().map(toAiMessage));
  return { summary, count: messages.length };
}

// How a channel is named in prompts.
export function aiChannelName(channel) {
  return channel.type === "dm" ? "a direct message" : `#${channel.name}`;
}

// The shape the AI service expects: { sender, text, time }
export function toAiMessage(message) {
  const names = message.attachments.map((file) => file.name).join(", ");
  let text = message.text || `[shared files: ${names}]`;
  if (message.parentId) text = `(thread reply) ${text}`;

  return {
    sender: message.senderId?.name || "Deleted user",
    text,
    time: message.createdAt.toISOString().slice(0, 16).replace("T", " ") + " UTC",
  };
}
