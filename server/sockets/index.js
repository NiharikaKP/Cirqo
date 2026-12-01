import { Server } from "socket.io";
import { CLIENT_URLS } from "../config/env.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import { addConnection, isOnline, removeConnection } from "../services/presence.js";
import { emitTo, rooms, setIo } from "../services/realtime.js";
import { readToken } from "../utils/token.js";
import { registerChatHandlers } from "./chatHandlers.js";

// Attaches Socket.IO to the same HTTP server that Express uses.
export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: CLIENT_URLS },
    maxHttpBufferSize: 100 * 1024, // 100 KB, same limit as REST bodies
  });
  setIo(io);

  io.use(authenticate);
  io.on("connection", handleConnection);
  return io;
}

// Runs before "connection". Without a valid JWT the socket is refused.
async function authenticate(socket, next) {
  try {
    const userId = readToken(socket.handshake.auth?.token);
    const user = userId ? await User.findById(userId) : null;
    if (!user) {
      const error = new Error("Please log in again");
      error.data = { status: 401 }; // tells the client that retrying won't help
      return next(error);
    }

    socket.data.user = { _id: user._id.toString(), name: user.name, avatar: user.avatar };
    socket.data.workspaceIds = await findWorkspaceIds(user._id);
    next();
  } catch (err) {
    console.error(err);
    next(new Error("Something went wrong on the server"));
  }
}

// Not async on purpose: the handlers must be registered before the client's first event arrives.
function handleConnection(socket) {
  const { user, workspaceIds } = socket.data;
  const userId = user._id;

  socket.join(rooms.user(userId));
  for (const id of workspaceIds) socket.join(rooms.workspace(id));

  registerChatHandlers(socket);

  if (addConnection(userId)) announce(userId, workspaceIds, true);

  socket.on("disconnect", async () => {
    if (!removeConnection(userId)) return; // another tab is still open
    try {
      // Read again: the user may have joined a workspace since they connected.
      const ids = await findWorkspaceIds(userId);
      // They may have come back (page refresh) while we were waiting for the database.
      if (!isOnline(userId)) announce(userId, ids, false);
    } catch (err) {
      console.error("Could not announce offline:", err.message);
    }
  });
}

function findWorkspaceIds(userId) {
  return Workspace.find({ "members.userId": userId }).distinct("_id");
}

function announce(userId, workspaceIds, online) {
  for (const id of workspaceIds) emitTo(rooms.workspace(id), "presence:update", { userId, online });
}
