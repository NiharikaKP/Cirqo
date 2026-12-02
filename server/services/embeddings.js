// Creates the embeddings (lists of 768 numbers) that semantic search compares.
// It runs in the background: chat never waits for it, and a failure only means that
// one message can't be found by meaning until scripts/backfillEmbeddings.js runs.
import Message from "../models/Message.js";
import { aiIsSetUp, embed } from "./ai.js";

const BATCH_SIZE = 50; // the AI service takes at most 50 texts per request
const WAIT = 1000; // ms. Messages sent within one second share one request to Gemini.

const queue = []; // [{ _id, text }] waiting for an embedding
let timer = null;

// Called after a message is saved or edited.
export function queueEmbedding(message) {
  if (!message.text || !aiIsSetUp()) return;
  queue.push({ _id: message._id, text: message.text });
  if (!timer) timer = setTimeout(flush, WAIT);
}

async function flush() {
  timer = null;
  const batch = queue.splice(0, BATCH_SIZE);
  if (queue.length > 0) timer = setTimeout(flush, WAIT); // more than one batch was waiting

  try {
    const vectors = await embed(batch.map((item) => item.text));
    await saveEmbeddings(batch, vectors);
  } catch (err) {
    console.error(`Could not create ${batch.length} embedding(s): ${err.message}`);
  }
}

// items = [{ _id, text }], vectors in the same order. Also used by the backfill script.
export async function saveEmbeddings(items, vectors) {
  const updates = items.map((item, index) => ({
    updateOne: {
      // Same text and not deleted: if the message was edited or deleted while Gemini was working,
      // this old vector must not be saved over it.
      filter: { _id: item._id, text: item.text, deletedAt: null },
      update: { $set: { embedding: vectors[index] } },
      timestamps: false, // nothing the user can see changed, so updatedAt stays
    },
  }));
  await Message.bulkWrite(updates);
}
