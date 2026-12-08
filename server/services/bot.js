// Cirqo Bot: the system user that answers slash commands, sends reminders and posts webhook messages.
import { randomBytes } from "node:crypto";
import Channel from "../models/Channel.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import { toDmView } from "./channels.js";
import { emitTo, rooms } from "./realtime.js";

const BOT_EMAIL = "bot@cirqo.invalid"; // ".invalid" can never be a real address, so nobody can sign up with it
let bot = null; // { _id, name, avatar, isBot } after ensureBot()

// Creates the bot if it doesn't exist and adds it to every workspace that doesn't have it yet.
// Runs when the server starts (and at the end of the seed script).
export async function ensureBot() {
  const user = await User.findOneAndUpdate(
    { email: BOT_EMAIL },
    { $set: { name: "Cirqo Bot", isBot: true } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  bot = { _id: user._id.toString(), name: user.name, avatar: user.avatar, isBot: true };

  await Workspace.updateMany(
    { "members.userId": { $ne: user._id } },
    { $push: { members: { userId: user._id, role: "member" } } }
  );
  return bot;
}

// The bot as a message sender: { _id, name, avatar, isBot: true }.
export function getBot() {
  if (!bot) throw new Error("Cirqo Bot is not loaded yet (ensureBot was not called)");
  return bot;
}

// An answer that only one person sees, e.g. /help. It is never saved: it goes to that person's
// open tabs and disappears on reload. pending = "thinking…"; sending again with the same id replaces it.
export function sendEphemeral(userId, channelId, text, { id = newEphemeralId(), pending = false } = {}) {
  const payload = {
    _id: id,
    channelId,
    parentId: null,
    text,
    ephemeral: true,
    pending,
    senderId: getBot(),
    createdAt: new Date(),
  };
  emitTo(rooms.user(userId), "message:ephemeral", payload);
  return id;
}

function newEphemeralId() {
  return `eph-${randomBytes(8).toString("hex")}`;
}

// The DM between the bot and a user, where reminders arrive. Created the first time it's needed.
export async function findOrCreateBotDm(userId, workspaceId) {
  const botId = getBot()._id;
  const dmKey = [botId, userId.toString()].sort().join(":"); // same rule as dmController
  const existing = await Channel.findOne({ dmKey });
  if (existing) return existing;

  let dm;
  try {
    dm = await Channel.create({
      workspaceId,
      type: "dm",
      dmKey,
      members: [{ userId: botId }, { userId }],
      createdBy: botId,
    });
  } catch (err) {
    // Two reminders at the same moment: the unique dmKey refused the second one. Use the first.
    if (err.code === 11000) return Channel.findOne({ dmKey });
    throw err;
  }
  emitTo(rooms.user(userId), "channel:new", await toDmView(dm, userId, getBot()));
  return dm;
}
