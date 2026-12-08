import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import HttpError from "../utils/HttpError.js";
import { asId } from "../utils/validate.js";
import { findMember } from "./access.js";
import { rooms } from "./realtime.js";

// What the client gets for a channel. The raw members list stays on the server,
// because it contains when each person last read the channel.
export async function toChannelView(channel, userId) {
  const me = findMember(channel, userId);
  const view = {
    _id: channel._id,
    workspaceId: channel.workspaceId,
    name: channel.name,
    type: channel.type,
    createdBy: channel.createdBy,
    createdAt: channel.createdAt,
    topic: channel.topic || "",
    memberCount: channel.members.length,
    isMember: Boolean(me),
    lastReadAt: me ? me.lastReadAt : null,
    unreadCount: me ? await countUnread(channel._id, userId, me.lastReadAt) : 0,
  };
  // "Add people" needs to know who is in already. Only members ever get to see a private channel.
  if (channel.type === "private") view.memberIds = channel.members.map((member) => member.userId);
  return view;
}

// A DM has no name of its own. The client shows the other person instead.
export async function toDmView(dm, userId, otherUser) {
  const { _id, name, avatar } = otherUser;
  return { ...(await toChannelView(dm, userId)), otherUser: { _id, name, avatar, isBot: Boolean(otherUser.isBot) } };
}

// Who hears about changes to a channel (channel:new, channel:updated): the whole workspace for a
// public channel, only the members for a private channel or a DM.
export function audienceRooms(channel) {
  if (channel.type === "public") return rooms.workspace(channel.workspaceId);
  return channel.members.map((member) => rooms.user(member.userId));
}

// Socket event channel:read: everything up to now counts as read.
export async function markRead(channelId, userId) {
  // The filter is also the permission check: only members have a lastReadAt to change.
  const result = await Channel.updateOne(
    { _id: asId(channelId, "channel"), "members.userId": userId },
    { $set: { "members.$.lastReadAt": new Date() } }
  );
  if (result.matchedCount === 0) throw new HttpError(403, "You are not a member of this channel");
}

// Unread = top-level, not deleted, not mine, newer than my lastReadAt.
function countUnread(channelId, userId, lastReadAt) {
  return Message.countDocuments({
    channelId,
    parentId: null,
    deletedAt: null,
    senderId: { $ne: userId },
    createdAt: { $gt: lastReadAt },
  });
}
