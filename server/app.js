import express from "express";
import cors from "./middleware/cors.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import aiRoutes from "./routes/aiRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import channelRoutes from "./routes/channelRoutes.js";
import dmRoutes from "./routes/dmRoutes.js";
import hookRoutes from "./routes/hookRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import presenceRoutes from "./routes/presenceRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";

const app = express();

app.disable("x-powered-by");
// Render puts one proxy in front of us. Trusting it gives the rate limiter the real client IP.
app.set("trust proxy", 1);

// Safety headers for every answer. The API only sends JSON, so browsers must never guess another
// type (nosniff), never show it inside a frame, and never pass our URLs on to other sites.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
app.use(cors);
app.use(express.json({ limit: "100kb" }));

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/channels", channelRoutes);
app.use("/api/dms", dmRoutes);
app.use("/api/presence", presenceRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/hooks", hookRoutes);

// These two must stay last.
app.use(notFound);
app.use(errorHandler);

export default app;
