import bcrypt from "bcryptjs";
import User from "../models/User.js";
import HttpError from "../utils/HttpError.js";
import { createToken } from "../utils/token.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_TAKEN = "An account with this email already exists";

// Anything that is not a string becomes "". This also blocks NoSQL injection
// such as { "email": { "$gt": "" } }.
function asText(value) {
  return typeof value === "string" ? value : "";
}

// POST /api/auth/register
export async function register(req, res) {
  const name = asText(req.body?.name).trim().replace(/\s+/g, " ");
  const email = asText(req.body?.email).trim().toLowerCase();
  const password = asText(req.body?.password);

  if (name.length < 2 || name.length > 50) {
    throw new HttpError(400, "Name must be 2 to 50 characters");
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new HttpError(400, "Enter a valid email address");
  }
  // bcrypt ignores everything after 72 bytes, so longer passwords are rejected.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Password must be 8 to 72 characters");
  }
  if (await User.exists({ email })) throw new HttpError(409, EMAIL_TAKEN);

  const passwordHash = await bcrypt.hash(password, 10);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    // Two requests at the same moment: the unique index rejects the second one.
    if (err.code === 11000) throw new HttpError(409, EMAIL_TAKEN);
    throw err;
  }

  res.status(201).json({ token: createToken(user._id), user });
}

// POST /api/auth/login
export async function login(req, res) {
  const email = asText(req.body?.email).trim().toLowerCase();
  const password = asText(req.body?.password);
  if (!email || !password) throw new HttpError(400, "Enter your email and password");

  const user = await User.findOne({ email }).select("+passwordHash");
  const matches = user ? await bcrypt.compare(password, user.passwordHash) : false;

  // Same message for both cases, so nobody can find out which emails are registered.
  if (!matches) throw new HttpError(401, "Wrong email or password");

  res.json({ token: createToken(user._id), user });
}

// GET /api/auth/me (requireAuth has already loaded the user)
export function me(req, res) {
  res.json({ user: req.user });
}
