import Message from "../models/Message.js";
import { findMember } from "./access.js";

// What the client gets for a channel. The raw members list stays on the server,
// because it contains when each person last read the channel.
export async function toChannelView(channel, userId) {
  const me = findMember(channel, userId);
  return {
    _id: channel._id,
    workspaceId: channel.workspaceId,
    name: channel.name,
    type: channel.type,
    createdBy: channel.createdBy,
    createdAt: channel.createdAt,
    memberCount: channel.members.length,
    isMember: Boolean(me),
    lastReadAt: me ? me.lastReadAt : null,
    unreadCount: me ? await countUnread(channel._id, userId, me.lastReadAt) : 0,
  };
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
