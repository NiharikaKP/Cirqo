import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { readToken } from "../utils/token.js";

// Builds the function that answers when a client goes over the limit.
function tooMany(message) {
  return (req, res) => res.status(429).json({ error: message });
}

// Who a request counts against: the logged-in user if the token is valid, otherwise the IP address.
// Per user, because a whole class behind one college Wi-Fi shares one IP and would block each other.
// Checking the token's signature is cheap (no database), so this runs before requireAuth.
function userOrIp(req) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  const userId = scheme === "Bearer" && token ? readToken(token) : null;
  return userId ? `user:${userId}` : `ip:${ipKeyGenerator(req.ip)}`;
}

// Every /api route: stops one client from flooding the server.
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: userOrIp,
  handler: tooMany("Too many requests. Please try again in a minute"),
});

// Catch me up and search call Gemini, which has a daily quota. Counted per user, not per IP,
// so one busy college network doesn't block everyone. Must come after requireAuth.
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.userId,
  handler: tooMany("You're using AI features very fast. Please wait a minute"),
});

// Incoming webhooks: counted per webhook URL, so one noisy script can't flood a channel.
export const hookLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.params.token,
  handler: tooMany("This webhook is posting too fast. Please wait a minute"),
});

// Login and register: slows down password guessing. Only failed attempts count,
// so many students behind one college IP can still log in normally.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: tooMany("Too many failed attempts. Please try again in 15 minutes"),
});
