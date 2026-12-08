// The only file that talks to the Python AI service (ai/). Every request carries the
// x-internal-key header, so nobody else can use the service and our Gemini key.
import HttpError from "../utils/HttpError.js";

const SUMMARY_TIMEOUT = 60_000; // Render's free tier can need about a minute to wake up
const EMBED_TIMEOUT = 60_000;
const SMART_REPLIES_TIMEOUT = 15_000; // only suggestions: if it is slow, the chips just don't appear

export function aiIsSetUp() {
  return Boolean(process.env.AI_URL && process.env.AI_KEY);
}

async function callAi(path, body, timeout) {
  if (!aiIsSetUp()) throw new HttpError(503, "AI features are not set up on this server");

  const url = process.env.AI_URL.replace(/\/$/, "") + path;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-key": process.env.AI_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  } catch (err) {
    // Our own time limit ran out (the service or Gemini is slow right now).
    if (err.name === "TimeoutError") throw new HttpError(502, "The AI service took too long. Try again");
    // Service down, or the network failed.
    throw new HttpError(502, "The AI service is not reachable. Try again in a minute");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(`AI service ${path} answered ${response.status}: ${data.error}`);
    throw new HttpError(502, "The AI service could not do this right now. Try again");
  }
  return data;
}

// channel = a name to show in the prompt. messages = [{ sender, text, time }]. Returns the bullets.
export async function summarize(channel, messages) {
  const data = await callAi("/summarize", { channel, messages }, SUMMARY_TIMEOUT);
  return data.summary;
}

// texts = up to 50 non-empty strings. Returns one vector of 768 numbers per text, in the same order.
export async function embed(texts, timeout = EMBED_TIMEOUT) {
  const data = await callAi("/embed", { texts }, timeout);
  return data.vectors;
}

// Suggests up to 3 short replies for `me`. messages = [{ sender, text, time }], oldest first.
export async function smartReplies(channel, me, messages) {
  const data = await callAi("/smart-replies", { channel, me, messages }, SMART_REPLIES_TIMEOUT);
  return Array.isArray(data.replies) ? data.replies.filter((reply) => typeof reply === "string").slice(0, 3) : [];
}

// /ask: answers a question from the given messages ([{ sender, text, time, channel }]). Returns the answer.
export async function ask(question, me, messages) {
  const data = await callAi("/ask", { question, me, messages }, SUMMARY_TIMEOUT);
  return data.answer;
}

// Asks whether a message must be blocked. Returns { flagged, category, reason }.
// The timeout is short on purpose: sending a message must never wait long for this.
export async function moderate(text, timeout) {
  return callAi("/moderate", { text }, timeout);
}
