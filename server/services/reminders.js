// Sends reminders set with "/remind me …". Every 30 seconds it looks for reminders that are due
// and Cirqo Bot sends each one as a DM to the person who set it.
import Reminder from "../models/Reminder.js";
import { findOrCreateBotDm } from "./bot.js";
import { createBotMessage } from "./messages.js";

const INTERVAL = 30 * 1000;
const MAX_PER_RUN = 50; // the rest waits for the next run, so one run never takes too long

let running = false;

export function startReminderScheduler() {
  sendDueReminders(); // reminders that came due while the server was off
  // unref: this timer alone doesn't keep Node running (e.g. in scripts).
  setInterval(sendDueReminders, INTERVAL).unref();
}

async function sendDueReminders() {
  if (running) return; // the previous run is still busy
  running = true;
  try {
    for (let i = 0; i < MAX_PER_RUN; i++) {
      // The claim: find a due "pending" reminder and mark it "sent" in ONE atomic step.
      // If several servers run this at the same moment, only one of them gets each reminder,
      // so nobody is reminded twice.
      const reminder = await Reminder.findOneAndUpdate(
        { status: "pending", dueAt: { $lte: new Date() } },
        { $set: { status: "sent", sentAt: new Date() } },
        { sort: { dueAt: 1 }, new: true }
      );
      if (!reminder) break;
      await deliver(reminder);
    }
  } catch (err) {
    console.error("Reminder scheduler:", err.message);
  } finally {
    running = false;
  }
}

async function deliver(reminder) {
  try {
    const dm = await findOrCreateBotDm(reminder.userId, reminder.workspaceId);
    await createBotMessage({ channel: dm, text: `⏰ Reminder: ${reminder.text}` });
  } catch (err) {
    console.error(`Could not send reminder ${reminder._id}:`, err.message);
    await Reminder.updateOne({ _id: reminder._id }, { $set: { status: "failed" } });
  }
}
