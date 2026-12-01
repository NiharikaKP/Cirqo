// Used by both POST /channels/:id/messages and the message:send socket event,
// so both follow the same rules.
import Message from "../models/Message.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";
import { getJoinedChannel } from "./access.js";
import { emitTo, rooms, toPlain } from "./realtime.js";

const MAX_TEXT = 4000;
const MAX_ATTACHMENTS = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

// sender = { _id, name, avatar } of the logged-in user.
export async function createMessage({ sender, channelId, text, attachments, parentId }) {
  const channel = await getJoinedChannel(channelId, sender._id);

  const cleanText = asText(text).trim();
  const cleanAttachments = checkAttachments(attachments);
  if (!cleanText && cleanAttachments.length === 0) throw new HttpError(400, "Write a message first");
  if (cleanText.length > MAX_TEXT) {
    throw new HttpError(400, `Messages can have at most ${MAX_TEXT} characters`);
  }
  // Phase 4 adds threads. Until then, refuse instead of saving a reply as a normal message.
  if (parentId) throw new HttpError(400, "Thread replies are not available yet");

  // Save first, broadcast second: nobody ever sees a message that isn't in the database.
  const saved = await Message.create({
    channelId: channel._id,
    workspaceId: channel.workspaceId,
    senderId: sender._id,
    text: cleanText,
    attachments: cleanAttachments,
  });

  // Same shape as populate("senderId", "name avatar"), without asking the database again.
  const message = toPlain({ ...saved.toJSON(), senderId: sender });
  emitTo(rooms.channel(channel._id), "message:new", message);
  return message;
}

// Keeps only the known fields. Throws a 400 if anything looks wrong.
function checkAttachments(attachments) {
  if (attachments === undefined || attachments === null) return [];
  if (!Array.isArray(attachments) || attachments.length > MAX_ATTACHMENTS) {
    throw new HttpError(400, `A message can have at most ${MAX_ATTACHMENTS} files`);
  }

  return attachments.map((file) => {
    const url = asText(file?.url);
    const name = asText(file?.name).trim().slice(0, 200);
    const kind = file?.kind === "image" ? "image" : "file";
    const size = file?.size;

    // https only: a "javascript:" link would run code when someone clicks it.
    const validUrl = url.startsWith("https://") && url.length <= 1000;
    const validSize = typeof size === "number" && size >= 0 && size <= MAX_FILE_SIZE;
    if (!validUrl || !name || !validSize) throw new HttpError(400, "One of the files is not valid");

    return { url, name, kind, size };
  });
}
