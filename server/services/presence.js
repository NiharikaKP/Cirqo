// Who is online right now. Kept in memory: it only matters while the server is running.
// We count connections, because one user can have several tabs open.
const connections = new Map(); // userId → number of open sockets

// Returns true if the user just came online (this is their first tab).
export function addConnection(userId) {
  const count = (connections.get(userId) || 0) + 1;
  connections.set(userId, count);
  return count === 1;
}

// Returns true if the user just went offline (they closed their last tab).
export function removeConnection(userId) {
  const count = (connections.get(userId) || 0) - 1;
  if (count > 0) {
    connections.set(userId, count);
    return false;
  }
  connections.delete(userId);
  return true;
}

export function isOnline(userId) {
  return connections.has(userId);
}
