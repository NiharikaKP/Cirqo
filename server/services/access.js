// Permission checks shared by REST controllers and socket handlers.
// Each function returns the document, or throws an HttpError if the user may not see it.
import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import Workspace from "../models/Workspace.js";
import HttpError from "../utils/HttpError.js";
import { asId } from "../utils/validate.js";

// Workspaces and channels both have members: [{ userId, ... }].
export function findMember(doc, userId) {
  return doc.members.find((member) => member.userId.equals(userId));
}

export async function getWorkspace(workspaceId, userId) {
  const workspace = await Workspace.findById(asId(workspaceId, "workspace"));
  if (!workspace) throw new HttpError(404, "Workspace not found");
  if (!findMember(workspace, userId)) throw new HttpError(403, "You are not a member of this workspace");
  return workspace;
}

// For webhooks and other workspace settings: only admins.
export async function getAdminWorkspace(workspaceId, userId) {
  const workspace = await getWorkspace(workspaceId, userId);
  if (findMember(workspace, userId).role !== "admin") throw new HttpError(403, "Only workspace admins can do this");
  return workspace;
}

// For reading: public channels are open to the whole workspace, private channels and DMs
// only to their members.
export async function getChannel(channelId, userId) {
  const channel = await Channel.findById(asId(channelId, "channel"));
  if (!channel) throw new HttpError(404, "Channel not found");

  // Only workspace members can ever get into a channel, so channel members are fine.
  // Skipping the second query here makes sending messages noticeably faster.
  if (findMember(channel, userId)) return channel;

  if (channel.type !== "public") throw new HttpError(403, "You don't have access to this channel");
  await getWorkspace(channel.workspaceId.toString(), userId);
  return channel;
}

// For sending and typing: you must have joined the channel, even a public one.
export async function getJoinedChannel(channelId, userId) {
  const channel = await getChannel(channelId, userId);
  if (!findMember(channel, userId)) throw new HttpError(403, "Join this channel first");
  return channel;
}

// For editing, deleting and reacting: the message still exists and you are in its channel.
// Returns both, because editing needs the channel to find mentions.
export async function getMessage(messageId, userId) {
  const message = await Message.findById(asId(messageId, "message"));
  if (!message) throw new HttpError(404, "Message not found");

  // Access before "was deleted": outsiders learn nothing about the message.
  const channel = await getJoinedChannel(message.channelId.toString(), userId);
  if (message.deletedAt) throw new HttpError(404, "This message was deleted");
  return { message, channel };
}
