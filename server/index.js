import { CLOUDINARY_CLOUD, MODERATION_TIMEOUT_MS, PORT, features } from "./config/env.js"; // must be the first import: it loads .env
import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { ensureBot } from "./services/bot.js";
import { startReminderScheduler } from "./services/reminders.js";
import { createSocketServer } from "./sockets/index.js";

// Last safety net: log unexpected promise errors instead of crashing the server.
process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));

const server = http.createServer(app);
createSocketServer(server);

try {
  await connectDB();
  await ensureBot(); // Cirqo Bot must exist (and be in every workspace) before anyone uses a command
} catch (err) {
  console.error("Could not connect to MongoDB:", err.message);
  process.exit(1);
}
startReminderScheduler();

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  // One line that says which optional features are switched on by the env vars (see PLAN.md).
  const onOff = (on) => (on ? "on" : "off");
  console.log(
    `Optional features: AI ${onOff(features.ai)}, Google sign-in ${onOff(features.googleSignIn)}, moderation ${onOff(features.moderation)}` +
      (features.moderation ? ` (waits up to ${MODERATION_TIMEOUT_MS / 1000} s)` : "") +
      `, attachments from ${CLOUDINARY_CLOUD ? `Cloudinary cloud "${CLOUDINARY_CLOUD}" only` : "any Cloudinary cloud"}`
  );
});
