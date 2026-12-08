// Creates the demo workspace "JECRC Dev Club" with 4 demo users, channels, ~150 messages,
// threads, reactions, mentions and DMs. The content is in scripts/seedData.js.
// Run from the server folder:  npm run seed   (then: npm run backfill, for semantic search)
//
// Safe to run again: it only replaces the demo workspace and the DMs between demo users.
// Demo users are kept (same ids) and get their demo name and password back,
// so nothing else in the database ends up pointing at a deleted user.
import "../config/env.js"; // must be first: loads server/.env
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import { ensureBot } from "../services/bot.js";
import { findMentionedIds } from "../utils/mentions.js";
import { CHANNELS, CONVERSATIONS, DMS, MEERA_LAST_READ, PASSWORD, USERS, WORKSPACE_NAME } from "./seedData.js";

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;
const GAPS = [1, 3, 2, 4, 2, 5, 1, 3]; // minutes between messages, so times look natural
const now = Date.now();

await connectDB();

// ---------- 1. Users: create or reset them, keep their ids ----------
const passwordHash = await bcrypt.hash(PASSWORD, 10);
const users = {}; // userKey -> user document
for (const [key, { name, email }] of Object.entries(USERS)) {
  users[key] = await User.findOneAndUpdate(
    { email },
    { name, email, passwordHash, avatar: "" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}
const people = Object.values(users).map((u) => ({ _id: u._id, name: u.name }));

// ---------- 2. Remove the old demo data ----------
const oldWorkspaces = await Workspace.find({ name: WORKSPACE_NAME, ownerId: users.aarav._id });
const dmKeys = Object.keys(DMS).map((pair) => dmKeyOf(...pair.split(":")));
const oldChannels = await Channel.find({
  $or: [{ workspaceId: { $in: oldWorkspaces.map((w) => w._id) } }, { dmKey: { $in: dmKeys } }],
});
const oldChannelIds = oldChannels.map((c) => c._id);
const removed = await Message.deleteMany({ channelId: { $in: oldChannelIds } });
await Channel.deleteMany({ _id: { $in: oldChannelIds } });
await Workspace.deleteMany({ _id: { $in: oldWorkspaces.map((w) => w._id) } });
console.log(
  `Removed old demo data: ${oldWorkspaces.length} workspace(s), ${oldChannels.length} channel(s), ${removed.deletedCount} message(s)`
);

// ---------- 3. Workspace and channels ----------
const workspace = await Workspace.create({
  name: WORKSPACE_NAME,
  ownerId: users.aarav._id,
  members: Object.entries(users).map(([key, u]) => ({ userId: u._id, role: key === "aarav" ? "admin" : "member" })),
});

// Everybody has read everything, except Meera in the channels listed in MEERA_LAST_READ.
function lastReadOf(userKey, channelKey) {
  const hoursAgo = userKey === "meera" ? MEERA_LAST_READ[channelKey] : undefined;
  return new Date(hoursAgo ? now - hoursAgo * HOUR : now);
}

const channels = {}; // channelKey -> { doc, readers }
for (const { name, type, members } of CHANNELS) {
  const doc = await Channel.create({
    workspaceId: workspace._id,
    name,
    type,
    members: members.map((key) => ({ userId: users[key]._id, lastReadAt: lastReadOf(key, name) })),
    createdBy: users.aarav._id,
  });
  // Who can be mentioned: the whole workspace in public channels, only the members otherwise.
  const readers = type === "public" ? people : members.map((key) => people.find((p) => p._id.equals(users[key]._id)));
  channels[name] = { doc, readers, conversation: CONVERSATIONS[name] };
}

for (const [pair, conversation] of Object.entries(DMS)) {
  const [a, b] = pair.split(":");
  const other = a === "meera" ? b : a; // MEERA_LAST_READ uses "dm:<the other person>"
  const doc = await Channel.create({
    workspaceId: workspace._id,
    name: "",
    type: "dm",
    members: [a, b].map((key) => ({ userId: users[key]._id, lastReadAt: lastReadOf(key, `dm:${other}`) })),
    dmKey: dmKeyOf(a, b),
    createdBy: users[a]._id,
  });
  const readers = [a, b].map((key) => people.find((p) => p._id.equals(users[key]._id)));
  channels[`dm:${pair}`] = { doc, readers, conversation };
}

// ---------- 4. Messages ----------
// First build every message with its time, then sort by time and give out _ids in that order:
// the app pages messages by _id, so _id order must match time order.
const drafts = [];
for (const { doc: channel, readers, conversation } of Object.values(channels)) {
  for (const block of conversation) {
    let time = now - block.ago * HOUR;
    block.messages.forEach(([from, text, extra = {}], i) => {
      time += GAPS[i % GAPS.length] * MINUTE;
      const parent = makeDraft(channel, readers, from, text, extra, time, null);
      drafts.push(parent);

      // Replies come a few minutes after their parent.
      let replyTime = time;
      (extra.replies || []).forEach(([rFrom, rText, rExtra = {}], j) => {
        replyTime += (GAPS[(i + j + 3) % GAPS.length] + 1) * MINUTE;
        drafts.push(makeDraft(channel, readers, rFrom, rText, rExtra, replyTime, parent));
      });
      parent.replyCount = extra.replies?.length || 0;
    });
  }
}

drafts.sort((x, y) => x.createdAt - y.createdAt);
for (const draft of drafts) draft._id = new mongoose.Types.ObjectId();
for (const draft of drafts) {
  if (draft.parent) draft.parentId = draft.parent._id;
  delete draft.parent;
}

// A safety check: the content must never contain a time in the future.
if (drafts.some((d) => d.createdAt > now)) throw new Error("A seeded message is in the future, check the `ago` values");

// The raw MongoDB driver keeps our createdAt/updatedAt (Mongoose would set them to "now").
// Message.validate first runs the normal schema checks on every document.
for (const draft of drafts) await new Message(draft).validate();
await Message.collection.insertMany(drafts);

// ---------- 5. Report ----------
const topLevel = drafts.filter((d) => !d.parentId).length;
console.log(`Created workspace "${WORKSPACE_NAME}" with ${Object.keys(channels).length} channels and DMs`);
console.log(`Created ${drafts.length} messages (${topLevel} top-level, ${drafts.length - topLevel} thread replies)`);
console.log(`Invite link path: /join/${workspace.inviteCode}`);
console.log(`Log in with ${Object.values(USERS).map((u) => u.email).join(", ")} (password: ${PASSWORD})`);
console.log("Next: npm run backfill   (creates the embeddings for semantic search)");
await ensureBot(); // the new demo workspace needs Cirqo Bot (the server also does this when it starts)
await mongoose.disconnect();

// ---------- helpers ----------

function dmKeyOf(keyA, keyB) {
  // Same rule as dmController: the two user ids, sorted, joined by ":".
  return [users[keyA]._id.toString(), users[keyB]._id.toString()].sort().join(":");
}

function makeDraft(channel, readers, from, text, extra, time, parent) {
  const reactions = Object.entries(extra.react || {}).map(([emoji, keys]) => ({
    emoji,
    userIds: keys.map((key) => users[key]._id),
  }));
  // Same mention rule as the app, but nobody "mentions" themselves.
  const mentions = findMentionedIds(text, readers)
    .filter((id) => id !== users[from]._id.toString())
    .map((id) => new mongoose.Types.ObjectId(id));

  return {
    channelId: channel._id,
    workspaceId: channel.workspaceId,
    senderId: users[from]._id,
    text,
    attachments: [],
    reactions,
    parent, // replaced by parentId once every message has an _id
    parentId: null,
    replyCount: 0,
    mentions,
    editedAt: null,
    deletedAt: null,
    createdAt: new Date(time),
    updatedAt: new Date(time),
  };
}
