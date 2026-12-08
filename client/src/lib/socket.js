import { io } from "socket.io-client";
import { API_URL, getToken } from "./api";

// Longer than the server's longest wait: sending a message can wait up to 10 s for the toxicity filter.
const ACK_TIMEOUT = 15000;

// One connection for the whole app. null = logged out.
let socket = null;

export function connectSocket() {
  socket = io(API_URL, {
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
// error.moderation = true when the toxicity filter blocked the message.
export function emit(event, payload) {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) return reject(new Error("You're offline. Try again when you're back online"));

    socket.timeout(ACK_TIMEOUT).emit(event, payload, (timedOut, response) => {
      if (timedOut) reject(new Error("The server didn't answer. Try again"));
      else if (response.error) reject(Object.assign(new Error(response.error), { moderation: response.moderation === true }));
      else resolve(response);
    });
  });
}
