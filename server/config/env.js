// Loads server/.env into process.env and checks that required keys exist.
// Import this file first in index.js, so every other file can read process.env safely.
import { fileURLToPath } from "node:url";

try {
  // Built into Node 20.12+, so we don't need the dotenv package.
  process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch {
  // No .env file: normal in production, where Render sets the variables itself.
}

const required = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(", ")}. Check server/.env`);
  process.exit(1);
}

// Anyone who knows JWT_SECRET can make a login token for any account, so it must be long and random.
if (process.env.JWT_SECRET.length < 32) {
  console.warn("Warning: JWT_SECRET is shorter than 32 characters. Use a long random value (see README).");
}

export const PORT = process.env.PORT || 5000;

// CLIENT_URL may hold several origins separated by commas.
// A trailing slash is removed because browsers never send one in the Origin header.
export const CLIENT_URLS = process.env.CLIENT_URL.split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

// Optional features (PLAN.md: they switch themselves on from their env vars, and never break the app).
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID?.trim() || "";

// How long a message may wait for the toxicity filter. Gemini's free tier is sometimes slow,
// so this can be raised for a demo (e.g. 8000). Kept between 1 and 10 seconds; default 3 s (PLAN.md).
const timeout = Number(process.env.MODERATION_TIMEOUT_MS);
export const MODERATION_TIMEOUT_MS = Number.isFinite(timeout) && timeout >= 1000 ? Math.min(timeout, 10_000) : 3000;

// Attachments must be files uploaded to Cloudinary. With this set, only to our own cloud (CLAUDE.md).
export const CLOUDINARY_CLOUD = process.env.CLOUDINARY_CLOUD?.trim() || "";

export const features = {
  ai: Boolean(process.env.AI_URL && process.env.AI_KEY),
  googleSignIn: Boolean(GOOGLE_CLIENT_ID),
  // Moderation needs the AI service too.
  moderation: process.env.MODERATION_ENABLED === "true" && Boolean(process.env.AI_URL && process.env.AI_KEY),
};
