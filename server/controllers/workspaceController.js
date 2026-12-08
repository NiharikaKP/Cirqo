import mongoose from "mongoose";
import Channel from "../models/Channel.js";
import Workspace from "../models/Workspace.js";
import { getWorkspace } from "../services/access.js";
import { getBot } from "../services/bot.js";
import { toChannelView } from "../services/channels.js";
import { isOnline } from "../services/presence.js";
import { addUserToRoom, emitTo, rooms } from "../services/realtime.js";
import HttpError from "../utils/HttpError.js";
import { asText } from "../utils/validate.js";

// POST /api/workspaces
export async function createWorkspace(req, res) {
  const name = asText(req.body?.name).trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 50) {
    throw new HttpError(400, "Workspace name must be 2 to 50 characters");
  }

  // "general" is saved first: if the second save fails we only have a channel nobody can see,
  // never a workspace without its general channel.
  const workspaceId = new mongoose.Types.ObjectId();
  await Channel.create({
    workspaceId,
    name: "general",
    type: "public",
    members: [{ userId: req.userId }],
    createdBy: req.userId,
  });
  const workspace = await Workspace.create({
    _id: workspaceId,
    name,
    ownerId: req.userId,
    // Cirqo Bot is in every workspace: it answers commands and sends reminders.
    members: [
      { userId: req.userId, role: "admin" },
      { userId: getBot()._id, role: "member" },
    ],
  });

  addUserToRoom(req.userId, rooms.workspace(workspaceId));
  res.status(201).json(workspace);
}

// GET /api/workspaces
export async function listWorkspaces(req, res) {
  const workspaces = await Workspace.find({ "members.userId": req.userId })
    .select("-inviteCode")
    .sort({ _id: 1 });
  res.json(workspaces);
}

// GET /api/workspaces/:id
export async function showWorkspace(req, res) {
  res.json(await getWorkspace(req.params.id, req.userId));
}

// POST /api/workspaces/join/:inviteCode
export async function joinWorkspace(req, res) {
  const { inviteCode } = req.params;

  // The "$ne" filter and the "$push" run as one step in MongoDB, so clicking
  // Join twice can't add the same person twice.
  await Workspace.updateOne(
    { inviteCode, "members.userId": { $ne: req.userId } },
    { $push: { members: { userId: req.userId, role: "member" } } }
  );
  const workspace = await Workspace.findOne({ inviteCode });
  if (!workspace) throw new HttpError(404, "This invite link is not valid. Ask for a new one");

  await Channel.updateOne(
    { workspaceId: workspace._id, name: "general", "members.userId": { $ne: req.userId } },
    { $push: { members: { userId: req.userId, lastReadAt: new Date() } } }
  );

  // Tabs that are already connected start receiving this workspace's events.
  const room = rooms.workspace(workspace._id);
  addUserToRoom(req.userId, room);
  if (isOnline(req.userId)) emitTo(room, "presence:update", { userId: req.userId, online: true });

  res.json(workspace);
}

// GET /api/workspaces/:id/members
export async function listMembers(req, res) {
  const workspace = await getWorkspace(req.params.id, req.userId);
  await workspace.populate("members.userId", "name email avatar isBot");

  const members = workspace.members
    .filter((member) => member.userId) // a deleted account populates as null
    .map(({ userId: user, role }) => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role,
      isBot: user.isBot,
    }));
  res.json(members);
}

// GET /api/workspaces/:id/channels
export async function listChannels(req, res) {
  const workspace = await getWorkspace(req.params.id, req.userId);
  const channels = await Channel.find({
    workspaceId: workspace._id,
    $or: [{ type: "public" }, { type: "private", "members.userId": req.userId }],
  }).sort({ name: 1 });

  res.json(await Promise.all(channels.map((channel) => toChannelView(channel, req.userId))));
}

// POST /api/workspaces/:id/channels
export async function createChannel(req, res) {
  const workspace = await getWorkspace(req.params.id, req.userId);
  const name = toChannelName(asText(req.body?.name));
  const type = req.body?.type;

  if (name.length < 1 || name.length > 40) {
    throw new HttpError(400, "Channel name must be 1 to 40 letters, numbers or hyphens");
  }
  if (type !== "public" && type !== "private") {
    throw new HttpError(400, "Channel type must be public or private");
  }

  let channel;
  try {
    channel = await Channel.create({
      workspaceId: workspace._id,
      name,
      type,
      members: [{ userId: req.userId }],
      createdBy: req.userId,
    });
  } catch (err) {
    // Rejected by the unique { workspaceId, name } index.
    if (err.code === 11000) throw new HttpError(409, `The name "${name}" is already taken`);
    throw err;
  }

  const view = await toChannelView(channel, req.userId);
  const myRoom = rooms.user(req.userId);
  emitTo(myRoom, "channel:new", view); // my other tabs
  if (type === "public") {
    // The others are not members yet, so they get the channel as they see it.
    const othersView = { ...view, isMember: false, lastReadAt: null };
    emitTo(rooms.workspace(workspace._id), "channel:new", othersView, myRoom);
  }
  res.status(201).json(view);
}

// "Project Ideas!" → "project-ideas"
function toChannelName(text) {
  return text
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
