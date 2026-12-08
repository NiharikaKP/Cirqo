import mongoose from "mongoose";

// Set with "/remind me ...". services/reminders.js sends it as a DM from Cirqo Bot when it is due.
const reminderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.ObjectId, ref: "User", required: true },
    workspaceId: { type: mongoose.ObjectId, ref: "Workspace", required: true },
    channelId: { type: mongoose.ObjectId, ref: "Channel", required: true }, // where it was set
    text: { type: String, required: true, maxlength: 500 },
    dueAt: { type: Date, required: true },
    // pending → sent (or failed). Changing it from "pending" is how one server claims the reminder.
    status: { type: String, enum: ["pending", "sent", "failed"], default: "pending" },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false }
);

// The scheduler asks "pending and due" every 30 seconds.
reminderSchema.index({ status: 1, dueAt: 1 });

export default mongoose.model("Reminder", reminderSchema);
