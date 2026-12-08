// Everything that changes messages. createMessage is used by both POST /channels/:id/messages
// and the message:send socket event, so both follow the same rules.
import Message from "../models/Message.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import HttpError from "../utils/HttpError.js";
import { findMentionedIds } from "../utils/mentions.js";
import { asEmoji, asId, asText } from "../utils/validate.js";
import { getJoinedChannel, getMessage } from "./access.js";
import { queueEmbedding } from "./embeddings.js";
import { checkModeration } from "./moderation.js";
import { emitTo, rooms, toPlain } from "./realtime.js";

const MAX_TEXT = 4000;
const MAX_ATTACHMENTS = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_REACTIONS = 20; // different emojis on one message
const MAX_TRIES = 5; // saving a reaction

// sender = { _id, name, avatar } of the logged-in user.
// parentId = the top-level message this one replies to, or null/undefined for a normal message.
export async function createMessage({ sender, channelId, text, attachments, parentId }) {
  const cleanAttachments = checkAttachments(attachments);
  const cleanText = checkText(text, cleanAttachments);
  const isReply = parentId !== undefined && parentId !== null;
  const cleanParentId = isReply ? asId(parentId, "message") : null;

  // The lookups and the moderation check don't depend on each other, so they run at the same time:
  // the AI check (up to 3 s) then costs no extra time on top of the database round trips.
  // If any of them fails, nothing is saved.
  const [channel, parent] = await Promise.all([
    getJoinedChannel(channelId, sender._id),
    isReply ? Message.findById(cleanParentId).populate("senderId", "name avatar") : null,
    checkModeration(cleanText),
  ]);
  if (isReply) checkParent(parent, channel);

  const mentions = await findMentions(channel, cleanText);

  // Save first, broadcast second: nobody ever sees a message that isn't in the database.
  const saved = await Message.create({
    channelId: channel._id,
    workspaceId: channel.workspaceId,
    senderId: sender._id,
    text: cleanText,
    attachments: cleanAttachments,
    parentId: cleanParentId,
    mentions,
  });

  // Same shape as populate("senderId", "name avatar"), without asking the database again.
  const message = toPlain({ ...saved.toJSON(), senderId: sender });
  emitTo(rooms.channel(channel._id), "message:new", message);

  if (isReply) {
    // The parent shows "N replies", so everyone in the channel gets its new count.
    const updatedParent = await Message.findByIdAndUpdate(parent._id, { $inc: { replyCount: 1 } }, { new: true });
    emitTo(rooms.channel(channel._id), "message:updated", { ...updatedParent.toJSON(), senderId: parent.senderId });
  } else {
    // Everyone else in the channel, also when they are looking at another one.
    // Replies are not counted as unread (see CLAUDE.md, Threads).
    const others = channel.members.filter((member) => !member.userId.equals(sender._id));
    if (others.length > 0) {
      const userRooms = others.map((member) => rooms.user(member.userId));
      emitTo(userRooms, "unread:update", { channelId: channel._id });
    }
  }

  notifyMentioned(message, sender, mentions);
  queueEmbedding(message);
  return message;
}

// A reply must belong to a top-level message of the same channel that still exists.
function checkParent(parent, channel) {
  if (!parent || !parent.channelId.equals(channel._id)) throw new HttpError(404, "Message not found");
  if (parent.parentId) throw new HttpError(400, "You can only reply to a top-level message");
  if (parent.deletedAt) throw new HttpError(400, "You can't reply to a deleted message");
}

export async function editMessage({ user, messageId, text }) {
  const { message, channel } = await getMessage(messageId, user._id);
  if (!message.senderId.equals(user._id)) throw new HttpError(403, "You can only edit your own messages");

  const cleanText = checkText(text, message.attachments);
  const [mentions] = await Promise.all([findMentions(channel, cleanText), checkModeration(cleanText)]);

  // deletedAt is in the filter: if the message is deleted at the same moment, deleting wins.
  const saved = await Message.findOneAndUpdate(
    { _id: message._id, deletedAt: null },
    { $set: { text: cleanText, editedAt: new Date(), mentions } },
    { new: true }
  );
  if (!saved) throw new HttpError(404, "This message was deleted");

  const updated = toPlain({ ...saved.toJSON(), senderId: user });
  emitTo(rooms.channel(saved.channelId), "message:updated", updated);

  // Only people who were not mentioned before get a notification.
  const before = message.mentions.map(String);
  notifyMentioned(updated, user, mentions.filter((id) => !before.includes(id)));
  queueEmbedding(updated); // the meaning changed, so search needs a new embedding
  return updated;
}

// Soft delete: the message stays in the list as "This message was deleted", its content is gone.
export async function deleteMessage({ user, messageId }) {
  const { message } = await getMessage(messageId, user._id);
  if (!message.senderId.equals(user._id)) throw new HttpError(403, "You can only delete your own messages");

  // deletedAt: null in the filter: if two tabs delete at the same moment, only the first one counts.
  const result = await Message.updateOne(
    { _id: message._id, deletedAt: null },
    { $set: { deletedAt: new Date(), text: "", attachments: [], mentions: [] }, $unset: { embedding: 1 } }
  );
  if (result.modifiedCount === 0) throw new HttpError(404, "This message was deleted");

  const { channelId, parentId } = message;
  emitTo(rooms.channel(channelId), "message:deleted", { messageId: message._id, channelId, parentId });

  // A deleted reply disappears from its thread, so the parent counts one reply less.
  if (parentId) {
    const parent = await Message.findByIdAndUpdate(parentId, { $inc: { replyCount: -1 } }, { new: true }).populate(
      "senderId",
      "name avatar"
    );
    if (parent) emitTo(rooms.channel(channelId), "message:updated", parent);
  }
}

// Adds my reaction, or removes it if I already reacted with this emoji.
export async function toggleReaction({ user, messageId, emoji }) {
  const cleanEmoji = asEmoji(emoji);

  // Two people can react in the same moment. Whoever saves second would overwrite the first one,
  // so we only save if the message hasn't changed since we read it. If it has, we start again.
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const { message } = await getMessage(messageId, user._id);
    const reactions = withToggled(message.reactions, cleanEmoji, user._id);

    const saved = await Message.findOneAndUpdate(
      { _id: message._id, deletedAt: null, updatedAt: message.updatedAt },
      { $set: { reactions } },
      { new: true }
    );
    if (saved) {
      const { _id, channelId } = saved;
      emitTo(rooms.channel(channelId), "reaction:updated", { messageId: _id, channelId, reactions });
      return reactions;
    }
  }
  throw new HttpError(409, "Too many people reacted at once. Try again");
}

// Returns the ids of the people mentioned in the text.
// Only people who can read the channel count: a mention must never show the text to an outsider.
async function findMentions(channel, text) {
  if (!text.includes("@")) return []; // most messages: no extra database query

  let userIds;
  if (channel.type === "public") {
    // Everyone in the workspace can read a public channel, also before joining it.
    const workspace = await Workspace.findById(channel.workspaceId).select("members.userId");
    userIds = workspace.members.map((member) => member.userId);
  } else {
    userIds = channel.members.map((member) => member.userId);
  }
  const people = await User.find({ _id: { $in: userIds } }).select("name");
  return findMentionedIds(text, people);
}

// Sends mention:new to each mentioned person, except the one who wrote it.
// parentId is extra (not in the contract table): it lets the client open the thread of a reply.
function notifyMentioned(message, sender, userIds) {
  const payload = {
    messageId: message._id,
    channelId: message.channelId,
    parentId: message.parentId,
    from: { _id: sender._id, name: sender.name },
    text: message.text,
  };
  for (const userId of userIds) {
    if (userId !== sender._id.toString()) emitTo(rooms.user(userId), "mention:new", payload);
  }
}

// Returns a new reactions list: [{ emoji, userIds }], without emojis that nobody uses any more.
function withToggled(reactions, emoji, userId) {
  const list = reactions.map((item) => ({ emoji: item.emoji, userIds: item.userIds.map(String) }));
  const existing = list.find((item) => item.emoji === emoji);

  if (!existing) {
    if (list.length >= MAX_REACTIONS) {
      throw new HttpError(400, `A message can have at most ${MAX_REACTIONS} different reactions`);
    }
    return [...list, { emoji, userIds: [userId] }];
  }

  if (existing.userIds.includes(userId)) {
    existing.userIds = existing.userIds.filter((id) => id !== userId);
  } else {
    existing.userIds.push(userId);
  }
  return list.filter((item) => item.userIds.length > 0);
}

// A message needs text or at least one file.
function checkText(text, attachments) {
  const cleanText = asText(text).trim();
  if (!cleanText && attachments.length === 0) throw new HttpError(400, "Write a message first");
  if (cleanText.length > MAX_TEXT) {
    throw new HttpError(400, `Messages can have at most ${MAX_TEXT} characters`);
  }
  return cleanText;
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
