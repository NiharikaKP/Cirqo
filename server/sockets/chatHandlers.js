import { describeError } from "../middleware/errors.js";
import { getChannel, getJoinedChannel } from "../services/access.js";
import { markRead } from "../services/channels.js";
import { runCommand } from "../services/commands.js";
import { createMessage, deleteMessage, editMessage, toggleReaction, votePoll } from "../services/messages.js";
import { rooms } from "../services/realtime.js";
import { useSocketQuota } from "../services/socketLimit.js";
import { asId } from "../utils/validate.js";

export function registerChatHandlers(socket) {
  const { user } = socket.data; // { _id, name, avatar }
  const userId = user._id;

  // The client opened a channel: from now on it receives that channel's events.
  on(socket, "channel:join", async ({ channelId }) => {
    const channel = await getChannel(channelId, userId);
    socket.join(rooms.channel(channel._id));
  });

  // The client opened another channel. No permission needed to stop listening.
  on(socket, "channel:leave", ({ channelId }) => {
    socket.leave(rooms.channel(asId(channelId, "channel")));
  });

  on(socket, "message:send", async ({ channelId, text, attachments, parentId }) => {
    const message = await createMessage({ sender: user, channelId, text, attachments, parentId });
    return { message };
  });

  on(socket, "message:edit", async ({ messageId, text }) => {
    return { message: await editMessage({ user, messageId, text }) };
  });

  on(socket, "message:delete", ({ messageId }) => deleteMessage({ user, messageId }));

  on(socket, "reaction:toggle", async ({ messageId, emoji }) => {
    return { reactions: await toggleReaction({ user, messageId, emoji }) };
  });

  on(socket, "channel:read", ({ channelId }) => markRead(channelId, userId));

  // Slash commands. Their answers arrive as message:ephemeral or as normal messages.
  on(socket, "command:run", ({ channelId, text, utcOffset }) => runCommand({ user, channelId, text, utcOffset }));

  on(socket, "poll:vote", async ({ messageId, option }) => {
    return { poll: await votePoll({ user, messageId, option }) };
  });

  on(socket, "typing:start", (payload) => sendTyping(payload, true));
  on(socket, "typing:stop", (payload) => sendTyping(payload, false));

  async function sendTyping({ channelId }, typing) {
    const channel = await getJoinedChannel(channelId, userId);
    // socket.to (not io.to) = everyone in the room except this socket.
    socket.to(rooms.channel(channel._id)).emit("typing:update", {
      channelId: channel._id.toString(),
      userId,
      name: user.name,
      typing,
    });
  }
}

// Wraps every handler: bad input or an error becomes ack({ error }) and never crashes the server.
// It also applies the rate limit, so a script can't flood a channel through the socket.
function on(socket, event, handler) {
  socket.on(event, async (...args) => {
    const last = args[args.length - 1];
    const ack = typeof last === "function" ? last : () => {};
    const payload = args[0] && typeof args[0] === "object" ? args[0] : {};
    try {
      useSocketQuota(socket.data.user._id, event);
      const result = await handler(payload);
      ack({ ok: true, ...result });
    } catch (err) {
      const { message, extra } = describeError(err);
      ack({ ...extra, error: message });
    }
  });
}
