import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { GOOGLE_CLIENT_ID } from "../config/env.js";
import User from "../models/User.js";
import HttpError from "../utils/HttpError.js";
import { createToken } from "../utils/token.js";
import { asText } from "../utils/validate.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_TAKEN = "An account with this email already exists";
const GOOGLE_ONLY = "This account uses Google sign-in. Use \"Continue with Google\" instead";

// Checks Google's ID tokens: signature (Google's public keys, cached by the library), expiry and audience.
const googleClient = new OAuth2Client();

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
  // Signed up with Google and never set a password: tell them how to get in. (Cirqo Bot has no
  // password either, but it can never log in, so it gets the normal answer.)
  if (user && !user.passwordHash && !user.isBot) throw new HttpError(401, GOOGLE_ONLY);
  const matches = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;

  // Same message for both cases, so nobody can find out which emails are registered.
  if (!matches) throw new HttpError(401, "Wrong email or password");

  res.json({ token: createToken(user._id), user });
}

// POST /api/auth/google { credential }
// credential = the ID token that the "Continue with Google" button gives the browser.
export async function googleSignIn(req, res) {
  if (!GOOGLE_CLIENT_ID) throw new HttpError(503, "Google sign-in is not set up on this server");

  const credential = asText(req.body?.credential);
  if (!credential || credential.length > 5000) throw new HttpError(400, "Google sign-in failed. Try again");

  let profile;
  try {
    // audience: the token must have been made for OUR app, not for some other website.
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    profile = ticket.getPayload();
  } catch {
    throw new HttpError(401, "Google sign-in failed. Try again");
  }
  // Only a verified email may log in to (or be linked with) an existing account.
  if (!profile?.sub || !profile.email || !profile.email_verified) {
    throw new HttpError(401, "Your Google account has no verified email");
  }

  const user = await findOrCreateGoogleUser(profile);
  res.json({ token: createToken(user._id), user });
}

// 1. Known Google account → that user.
// 2. Someone already registered with this email → link Google to that account.
// 3. Otherwise → a new account without a password.
async function findOrCreateGoogleUser(profile) {
  const email = profile.email.toLowerCase();
  const picture = typeof profile.picture === "string" && profile.picture.startsWith("https://") ? profile.picture : "";

  const known = await User.findOne({ googleId: profile.sub });
  if (known) return known;

  // googleId: { $exists: false } = never link an account that is already linked to another Google account.
  const linked = await User.findOneAndUpdate(
    { email, googleId: { $exists: false } },
    { $set: { googleId: profile.sub } },
    { new: true }
  );
  if (linked) {
    if (!linked.avatar && picture) {
      linked.avatar = picture;
      await linked.save();
    }
    return linked;
  }

  try {
    return await User.create({ name: googleName(profile, email), email, googleId: profile.sub, avatar: picture });
  } catch (err) {
    if (err.code !== 11000) throw err;
    // Two sign-ins at the same moment created the user first, or the email belongs to another Google account.
    const existing = await User.findOne({ googleId: profile.sub });
    if (existing) return existing;
    throw new HttpError(409, EMAIL_TAKEN);
  }
}

// Same rules as register: 2 to 50 characters. Falls back to the part of the email before "@".
function googleName(profile, email) {
  const name = asText(profile.name).trim().replace(/\s+/g, " ").slice(0, 50).trim();
  return name.length >= 2 ? name : email.split("@")[0].slice(0, 50).padEnd(2, "_");
}

// GET /api/auth/me (requireAuth has already loaded the user)
export function me(req, res) {
  res.json({ user: req.user });
}
