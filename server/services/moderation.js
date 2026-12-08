// Toxicity filter (Phase 6). Called by createMessage and editMessage before anything is saved.
// Switched on with MODERATION_ENABLED=true (and the AI service must be set up).
// MODERATION_TIMEOUT_MS = how long a message waits for the answer (default 3 s).
import { features, MODERATION_TIMEOUT_MS } from "../config/env.js";
import HttpError from "../utils/HttpError.js";
import { moderate } from "./ai.js";


// Throws a 400 with { moderation: true } if the AI flags the text.
// "Fail open": if the AI is down, slow or answers nonsense, the message is allowed and we log it.
// Blocking every message whenever Gemini has a bad minute would break the chat for everyone.
export async function checkModeration(text) {
  if (!features.moderation || !text) return;

  let verdict;
  try {
    verdict = await moderate(text, MODERATION_TIMEOUT_MS); // slower than this = we stop waiting
  } catch (err) {
    console.warn(`Moderation skipped (message allowed): ${err.message}`);
    return;
  }

  if (verdict?.flagged === true) {
    const reason = typeof verdict.reason === "string" && verdict.reason.trim() ? verdict.reason.trim() : "It breaks the community rules.";
    throw new HttpError(400, `Message blocked: ${reason}`, { moderation: true });
  }
}
