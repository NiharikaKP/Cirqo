import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import { SENDER_FIELDS } from "../models/User.js";
import { findMember, getChannel, getJoinedChannel, getWorkspace } from "../services/access.js";
import { toChannelView } from "../services/channels.js";
import { createMessage } from "../services/messages.js";
import { emitTo, removeUserFromRoom, rooms } from "../services/realtime.js";
import HttpError from "../utils/HttpError.js";
import { asId } from "../utils/validate.js";

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;

// POST /api/channels/:id/join
export async function joinChannel(req, res) {
  // getChannel already refuses private channels and DMs the user isn't in.
  const channel = await getChannel(req.params.id, req.userId);
  if (channel.type !== "public") throw new HttpError(403, "Only public channels can be joined");

  // Filter and push run as one step, so joining twice can't add two entries.
  const joined = await Channel.findOneAndUpdate(
    { _id: channel._id, "members.userId": { $ne: req.userId } },
    { $push: { members: { userId: req.userId, lastReadAt: new Date() } } },
    { new: true }
  );
  // No match = already a member. Load it again, the copy from above may be out of date.
  const current = joined || (await Channel.findById(channel._id));
  res.json(await toChannelView(current, req.userId));
}

// POST /api/channels/:id/leave
export async function leaveChannel(req, res) {
  const channel = await getChannel(req.params.id, req.userId);
  if (channel.type === "dm") throw new HttpError(400, "You can't leave a direct message");
  if (channel.name === "general") throw new HttpError(400, "You can't leave #general");

  await Channel.updateOne({ _id: channel._id }, { $pull: { members: { userId: req.userId } } });

  // A private channel is no longer visible to this user, so their open tabs must stop
  // receiving its messages. (A public one can still be read by the whole workspace.)
  if (channel.type === "private") removeUserFromRoom(req.userId, rooms.channel(channel._id));

  res.json({ ok: true });
}

// POST /api/channels/:id/members
// Private channels only. Everyone in the channel may add people from the workspace.
export async function addMember(req, res) {
  const userId = asId(req.body?.userId, "user");
  const channel = await getJoinedChannel(req.params.id, req.userId);
  if (channel.type !== "private") throw new HttpError(400, "People can only be added to private channels");

  const workspace = await getWorkspace(channel.workspaceId.toString(), req.userId);
  if (!findMember(workspace, userId)) throw new HttpError(404, "This person is not in the workspace");

  const added = await Channel.findOneAndUpdate(
    { _id: channel._id, "members.userId": { $ne: userId } },
    { $push: { members: { userId, lastReadAt: new Date() } } },
    { new: true }
  );
  // No match = somebody else added them already. Nothing to announce then.
  if (added) emitTo(rooms.user(userId), "channel:new", await toChannelView(added, userId));

  const current = added || (await Channel.findById(channel._id));
  res.json(await toChannelView(current, req.userId));
}

// GET /api/channels/:id/messages?before=<messageId>&limit=30
export async function listMessages(req, res) {
  const channel = await getChannel(req.params.id, req.userId);

  const filter = { channelId: channel._id, parentId: null };
  // MongoDB ids grow over time, so "older than this message" = "_id smaller than this one".
  if (req.query.before !== undefined) filter._id = { $lt: asId(req.query.before, "message") };

  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);

  // Take the newest ones first, then flip them: the client wants oldest → newest.
  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit)
    .populate("senderId", SENDER_FIELDS);
  res.json(messages.reverse());
}

// POST /api/channels/:id/messages
export async function postMessage(req, res) {
  const message = await createMessage({
    sender: { _id: req.userId, name: req.user.name, avatar: req.user.avatar },
    channelId: req.params.id,
    text: req.body?.text,
    attachments: req.body?.attachments,
    parentId: req.body?.parentId,
  });
  res.status(201).json(message);
}
