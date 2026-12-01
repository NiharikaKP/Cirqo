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

export const PORT = process.env.PORT || 5000;

// CLIENT_URL may hold several origins separated by commas.
// A trailing slash is removed because browsers never send one in the Origin header.
export const CLIENT_URLS = process.env.CLIENT_URL.split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);
