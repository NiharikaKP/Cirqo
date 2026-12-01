import { Server } from "socket.io";
import { CLIENT_URLS } from "../config/env.js";

// Attaches Socket.IO to the same HTTP server that Express uses.
// Phase 2 adds JWT verification (io.use), rooms and the chat events here.
export function createSocketServer(httpServer) {
  return new Server(httpServer, {
    cors: { origin: CLIENT_URLS },
  });
}
