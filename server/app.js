import express from "express";
import cors from "./middleware/cors.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import authRoutes from "./routes/authRoutes.js";
import channelRoutes from "./routes/channelRoutes.js";
import dmRoutes from "./routes/dmRoutes.js";
import presenceRoutes from "./routes/presenceRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";

const app = express();

app.disable("x-powered-by");
// Render puts one proxy in front of us. Trusting it gives the rate limiter the real client IP.
app.set("trust proxy", 1);

app.use(cors);
app.use(express.json({ limit: "100kb" }));

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/channels", channelRoutes);
app.use("/api/dms", dmRoutes);
app.use("/api/presence", presenceRoutes);

// These two must stay last.
app.use(notFound);
app.use(errorHandler);

export default app;
