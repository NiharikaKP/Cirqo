// Creates embeddings for every message that doesn't have one yet: old messages, seeded demo data,
// or messages sent while the AI service was down. Safe to run again at any time.
// Run from the server folder:  node scripts/backfillEmbeddings.js
import "../config/env.js"; // must be first: loads server/.env
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Message from "../models/Message.js";
import { aiIsSetUp, embed } from "../services/ai.js";
import { saveEmbeddings } from "../services/embeddings.js";

const BATCH_SIZE = 50; // the AI service takes at most 50 texts per request
const PAUSE = 1500; // ms between batches, to stay under Gemini's per-minute limit
const RETRY_PAUSE = 30_000; // after an error (usually "too many requests")
const MAX_TRIES = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!aiIsSetUp()) {
  console.error("AI_URL and AI_KEY must be set in server/.env");
  process.exit(1);
}

await connectDB();

const needsEmbedding = { deletedAt: null, text: { $ne: "" }, embedding: { $exists: false } };
const total = await Message.countDocuments(needsEmbedding);
console.log(`${total} message(s) need an embedding`);

let done = 0;
let failed = 0;
let lastId = null; // go through the messages in _id order, so a failed batch is skipped, not retried forever

while (true) {
  const filter = lastId ? { ...needsEmbedding, _id: { $gt: lastId } } : needsEmbedding;
  const batch = await Message.find(filter).sort({ _id: 1 }).limit(BATCH_SIZE).select("text");
  if (batch.length === 0) break;
  lastId = batch[batch.length - 1]._id;

  const saved = await embedBatch(batch);
  if (saved) done += batch.length;
  else failed += batch.length;
  console.log(`${done}/${total} done${failed ? `, ${failed} failed` : ""}`);
  await sleep(PAUSE);
}

console.log(failed ? `Finished. Run the script again for the ${failed} that failed.` : "Finished.");
await mongoose.disconnect();

// Returns true when the batch was saved.
async function embedBatch(batch) {
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    try {
      const vectors = await embed(batch.map((message) => message.text));
      await saveEmbeddings(batch, vectors);
      return true;
    } catch (err) {
      console.error(`Attempt ${attempt} failed: ${err.message}`);
      if (attempt < MAX_TRIES) await sleep(RETRY_PAUSE);
    }
  }
  return false;
}
