// Rate limit for socket events (REST has express-rate-limit, sockets need their own).
// Counted per user across all their tabs, in memory, in windows of 10 seconds (CLAUDE.md, Socket.IO).
import HttpError from "../utils/HttpError.js";

const WINDOW = 10 * 1000;

// Events that change something other people see are limited more strictly.
const WRITE_EVENTS = new Set([
  "message:send",
  "message:edit",
  "message:delete",
  "reaction:toggle",
  "poll:vote",
  "command:run",
]);
const LIMITS = { write: 30, other: 120 };

const counters = new Map(); // "userId:write" → { count, resetAt }

// Throws a 429 when the user has used up this window. Called before every socket handler.
export function useSocketQuota(userId, event) {
  const bucket = WRITE_EVENTS.has(event) ? "write" : "other";
  const key = `${userId}:${bucket}`;
  const now = Date.now();

  let counter = counters.get(key);
  if (!counter || now >= counter.resetAt) {
    counter = { count: 0, resetAt: now + WINDOW };
    counters.set(key, counter);
  }
  counter.count++;
  if (counter.count > LIMITS[bucket]) {
    throw new HttpError(429, "You're doing that too fast. Wait a few seconds and try again");
  }
}

// Old windows are forgotten once a minute, so the map doesn't grow forever.
setInterval(() => {
  const now = Date.now();
  for (const [key, counter] of counters) {
    if (now >= counter.resetAt) counters.delete(key);
  }
}, 60 * 1000).unref();
