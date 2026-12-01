// Lets controllers and services send socket events without importing the socket code.
let io = null;

export function setIo(server) {
  io = server;
}

// Room names in one place, so a typo can't send an event to the wrong people.
export const rooms = {
  user: (id) => `user:${id}`,
  workspace: (id) => `workspace:${id}`,
  channel: (id) => `channel:${id}`,
};

// Mongoose documents → plain JSON, so sockets send exactly what REST sends (ids as strings).
export function toPlain(value) {
  return JSON.parse(JSON.stringify(value));
}

// room can be one room or a list of rooms. Sockets that are in exceptRoom are left out.
export function emitTo(room, event, payload, exceptRoom = []) {
  io?.to(room).except(exceptRoom).emit(event, toPlain(payload));
}

// Adds or removes every open tab of a user to/from a room.
export function addUserToRoom(userId, room) {
  io?.in(rooms.user(userId)).socketsJoin(room);
}

export function removeUserFromRoom(userId, room) {
  io?.in(rooms.user(userId)).socketsLeave(room);
}
