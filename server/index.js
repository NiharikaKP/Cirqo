import { PORT } from "./config/env.js"; // must be the first import: it loads .env
import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { createSocketServer } from "./sockets/index.js";

// Last safety net: log unexpected promise errors instead of crashing the server.
process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));

const server = http.createServer(app);
createSocketServer(server);

try {
  await connectDB();
} catch (err) {
  console.error("Could not connect to MongoDB:", err.message);
  process.exit(1);
}

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
