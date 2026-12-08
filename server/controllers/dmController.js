// A DM is a channel of type "dm" with exactly two members. There is one DM per pair of people
// (see dmKey), and it is shown in every workspace that both of them belong to.
import Channel from "../models/Channel.js";
import User from "../models/User.js";
import { findMember, getWorkspace } from "../services/access.js";
import { toDmView } from "../services/channels.js";
import { emitTo, rooms } from "../services/realtime.js";
import HttpError from "../utils/HttpError.js";
import { asId } from "../utils/validate.js";

// POST /api/dms: finds the conversation with this person, or creates it.
export async function openDm(req, res) {
  const userId = asId(req.body?.userId, "user").toLowerCase();
  if (userId === req.userId) throw new HttpError(400, "You can't message yourself");

  const [workspace, otherUser] = await Promise.all([
    getWorkspace(req.body?.workspaceId, req.userId),
    User.findById(userId),
  ]);
  if (!otherUser || !findMember(workspace, userId)) {
    throw new HttpError(404, "This person is not in the workspace");
  }
  // Cirqo Bot opens its own DM to send reminders. Nobody can start one with it: it wouldn't answer.
  if (otherUser.isBot) throw new HttpError(400, "Cirqo Bot can't receive messages. Try /help in a channel");

  // Sorting makes the key the same, no matter which of the two opens the DM.
  const dmKey = [req.userId, userId].sort().join(":");
  const existing = await Channel.findOne({ dmKey });
  const dm = existing || (await createDm(workspace, dmKey, req.user, otherUser));

  res.json(await toDmView(dm, req.userId, otherUser));
}

async function createDm(workspace, dmKey, me, otherUser) {
  let dm;
  try {
    dm = await Channel.create({
      workspaceId: workspace._id,
      type: "dm",
      dmKey,
      members: [{ userId: me._id }, { userId: otherUser._id }],
      createdBy: me._id,
    });
  } catch (err) {
    // Both people clicked at the same moment: the unique dmKey refused the second one. Use the first.
    if (err.code === 11000) return Channel.findOne({ dmKey });
    throw err;
  }

  // Each of the two sees the other person as the title, so they get different views.
  emitTo(rooms.user(me._id), "channel:new", await toDmView(dm, me._id, otherUser));
  emitTo(rooms.user(otherUser._id), "channel:new", await toDmView(dm, otherUser._id, me));
  return dm;
}

// GET /api/dms?workspaceId=
export async function listDms(req, res) {
  const workspace = await getWorkspace(req.query.workspaceId, req.userId);
  const dms = await Channel.find({ type: "dm", "members.userId": req.userId });

  // Pair every DM with the other person, and keep those who are in this workspace.
  const pairs = dms
    .map((dm) => ({ dm, otherId: dm.members.find((member) => !member.userId.equals(req.userId)).userId }))
    .filter(({ otherId }) => findMember(workspace, otherId));

  const users = await User.find({ _id: { $in: pairs.map(({ otherId }) => otherId) } });
  const usersById = new Map(users.map((user) => [user._id.toString(), user]));

  const views = pairs
    .filter(({ otherId }) => usersById.has(otherId.toString())) // skips deleted accounts
    .map(({ dm, otherId }) => toDmView(dm, req.userId, usersById.get(otherId.toString())));
  res.json(await Promise.all(views));
}
