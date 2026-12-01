import { io } from "socket.io-client";
import { getToken } from "./api";

const ACK_TIMEOUT = 10000;

// One connection for the whole app. null = logged out.
let socket = null;

export function connectSocket() {
  socket = io(import.meta.env.VITE_API_URL, {
    // A function, so every reconnect sends the token that is valid at that moment.
    auth: (callback) => callback({ token: getToken() }),
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

// Sends an event and waits for the server's answer (the "ack").
// Throws an Error with a readable message if it did not work.
export function emit(event, payload) {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) return reject(new Error("You're offline. Try again when you're back online"));

    socket.timeout(ACK_TIMEOUT).emit(event, payload, (timedOut, response) => {
      if (timedOut) reject(new Error("The server didn't answer. Try again"));
      else if (response.error) reject(new Error(response.error));
      else resolve(response);
    });
  });
}
