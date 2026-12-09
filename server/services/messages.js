// Everything that changes messages. createMessage is used by both POST /channels/:id/messages
// and the message:send socket event, so both follow the same rules.
import { CLOUDINARY_CLOUD } from "../config/env.js";
import Message from "../models/Message.js";
import User, { SENDER_FIELDS } from "../models/User.js";
import Workspace from "../models/Workspace.js";
import HttpError from "../utils/HttpError.js";
import { findMentionedIds } from "../utils/mentions.js";
import { asEmoji, asId, asText } from "../utils/validate.js";
import { getJoinedChannel, getMessage } from "./access.js";
import { getBot } from "./bot.js";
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
// type, poll and meeting are only passed by our own code (slash commands, the Meet button),
// never taken from what a client sends.
export async function createMessage({ sender, channelId, text, attachments, parentId, type = "text", poll, meeting }) {
  const cleanAttachments = checkAttachments(attachments);
  const cleanText = checkText(text, cleanAttachments);
  const isReply = parentId !== undefined && parentId !== null;
  const cleanParentId = isReply ? asId(parentId, "message") : null;

  // The lookups and the moderation check don't depend on each other, so they run at the same time:
  // the AI check (up to 3 s) then costs no extra time on top of the database round trips.
  // If any of them fails, nothing is saved.
  const [channel, parent] = await Promise.all([
    getJoinedChannel(channelId, sender._id),
    isReply ? Message.findById(cleanParentId).populate("senderId", SENDER_FIELDS) : null,
    // A meeting's text is written by us around a checked link, so there is nothing to moderate.
    type === "meeting" ? null : checkModeration(cleanText),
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
    type,
    poll,
    meeting,
  });

  // Same shape as populate("senderId", SENDER_FIELDS), without asking the database again.
  const message = toPlain({ ...saved.toJSON(), senderId: sender });
  emitTo(rooms.channel(channel._id), "message:new", message);

  if (isReply) {
    // The parent shows "N replies", so everyone in the channel gets its new count.
    const updatedParent = await Message.findByIdAndUpdate(parent._id, { $inc: { replyCount: 1 } }, { new: true });
    emitTo(rooms.channel(channel._id), "message:updated", { ...updatedParent.toJSON(), senderId: parent.senderId });
  } else {
    // Replies are not counted as unread (see CLAUDE.md, Threads).
    announceUnread(channel, sender._id);
  }

  notifyMentioned(message, sender, mentions);
  queueEmbedding(message);
  return message;
}

// A message from Cirqo Bot: a reminder in a DM, or a webhook post (botName = the webhook's name).
// The bot doesn't need to be a member of the channel: only our own code calls this.
export async function createBotMessage({ channel, text, botName = "" }) {
  const bot = getBot();
  const cleanText = checkText(text, []);
  const mentions = await findMentions(channel, cleanText);

  const saved = await Message.create({
    channelId: channel._id,
    workspaceId: channel.workspaceId,
    senderId: bot._id,
    text: cleanText,
    botName,
    mentions,
  });

  const message = toPlain({ ...saved.toJSON(), senderId: bot });
  emitTo(rooms.channel(channel._id), "message:new", message);
  announceUnread(channel, bot._id);
  notifyMentioned(message, { _id: bot._id, name: botName || bot.name }, mentions);
  queueEmbedding(message);
  return message;
}

// Everyone else in the channel gets unread:update, also when they are looking at another one.
function announceUnread(channel, senderId) {
  const others = channel.members.filter((member) => !member.userId.equals(senderId));
  if (others.length > 0) {
    emitTo(
      others.map((member) => rooms.user(member.userId)),
      "unread:update",
      { channelId: channel._id }
    );
  }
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
  // Polls, meetings and topic changes are cards built from their own fields, not from the text.
  if (message.type && message.type !== "text") throw new HttpError(400, "This kind of message can't be edited");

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
      SENDER_FIELDS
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

// poll:vote. option = index of the option. Voting for my current option takes my vote back,
// another option moves it there. Same "only save if unchanged, else retry" idea as reactions.
export async function votePoll({ user, messageId, option }) {
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const { message } = await getMessage(messageId, user._id);
    if (message.type !== "poll") throw new HttpError(400, "This message is not a poll");
    if (!Number.isInteger(option) || option < 0 || option >= message.poll.options.length) {
      throw new HttpError(400, "Pick one of the poll's options");
    }

    const options = withVote(message.poll.options, option, user._id);
    const saved = await Message.findOneAndUpdate(
      { _id: message._id, deletedAt: null, updatedAt: message.updatedAt },
      { $set: { "poll.options": options } },
      { new: true }
    ).populate("senderId", SENDER_FIELDS);
    if (saved) {
      emitTo(rooms.channel(saved.channelId), "message:updated", saved);
      return toPlain(saved.poll);
    }
  }
  throw new HttpError(409, "Too many people voted at once. Try again");
}

// One vote per person: I'm removed from every option, and added to the chosen one
// unless I had already voted for it (then clicking it again removes my vote).
function withVote(options, index, userId) {
  const hadVoted = options[index].userIds.some((id) => id.equals(userId));
  return options.map((item, i) => {
    const others = item.userIds.filter((id) => !id.equals(userId));
    return { text: item.text, userIds: i === index && !hadVoted ? [...others, userId] : others };
  });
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

    const validUrl = isCloudinaryUrl(url);
    const validSize = typeof size === "number" && size >= 0 && size <= MAX_FILE_SIZE;
    if (!validUrl || !name || !validSize) throw new HttpError(400, "One of the files is not valid");

    return { url, name, kind, size };
  });
}

// Files are uploaded to Cloudinary by the browser, so a real attachment always points there.
// Any other link is refused: a "javascript:" link would run code when clicked, and an image from
// someone's own server would tell them the IP address of everyone who opens the channel.
function isCloudinaryUrl(text) {
  if (text.length > 1000) return false;
  let url;
  try {
    url = new URL(text);
  } catch {
    return false;
  }
  const cloud = url.pathname.split("/")[1]; // https://res.cloudinary.com/<cloud>/image/upload/…
  return (
    url.protocol === "https:" &&
    url.hostname === "res.cloudinary.com" &&
    !url.username &&
    !url.password &&
    Boolean(cloud) &&
    (!CLOUDINARY_CLOUD || cloud === CLOUDINARY_CLOUD)
  );
}
