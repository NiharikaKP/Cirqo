import User from "../models/User.js";
import HttpError from "../utils/HttpError.js";
import { readToken } from "../utils/token.js";

// Protects a route: needs "Authorization: Bearer <jwt>". Sets req.user and req.userId.
export default async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new HttpError(401, "Please log in");

  const userId = readToken(token);
  if (!userId) throw new HttpError(401, "Your session has expired. Please log in again");

  // The account may have been deleted after the token was issued.
  const user = await User.findById(userId);
  if (!user) throw new HttpError(401, "This account no longer exists");

  req.user = user;
  req.userId = user._id.toString();
  next();
}
