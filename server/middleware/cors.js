import { CLIENT_URLS } from "../config/env.js";

// Browsers only let our React app read API responses if we allow its origin.
export default function cors(req, res, next) {
  const origin = req.headers.origin;

  // The response depends on the Origin header, so caches must not mix them up.
  res.setHeader("Vary", "Origin");

  if (CLIENT_URLS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    res.setHeader("Access-Control-Max-Age", "600");
  }

  // "Preflight" request: the browser asks for permission before the real request.
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
}
