import Message from "../models/Message.js";
import { SENDER_FIELDS } from "../models/User.js";
import { getChannel } from "../services/access.js";
import HttpError from "../utils/HttpError.js";
import { asId } from "../utils/validate.js";

const MAX_REPLIES = 500; // a thread is short, so it is loaded at once, without pages

// GET /api/messages/:id/replies → { parent, replies }
export async function listReplies(req, res) {
  const parent = await Message.findById(asId(req.params.id, "message")).populate("senderId", SENDER_FIELDS);
  if (!parent) throw new HttpError(404, "Message not found");

  // Same rule as reading the channel. Both queries run at the same time; the replies are only
  // sent if the access check passes.
  const [, replies] = await Promise.all([
    getChannel(parent.channelId.toString(), req.userId),
    Message.find({ parentId: parent._id, deletedAt: null })
      .sort({ _id: 1 })
      .limit(MAX_REPLIES)
      .populate("senderId", SENDER_FIELDS),
  ]);
  if (parent.parentId) throw new HttpError(400, "This message is a reply, not a thread");

  // A deleted parent is still sent: its replies stay readable under "This message was deleted".
  res.json({ parent, replies });
}
