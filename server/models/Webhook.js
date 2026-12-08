import mongoose from "mongoose";

// An incoming webhook: POST /api/hooks/<token> { text } posts into one channel as a bot.
const webhookSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.ObjectId, ref: "Workspace", required: true },
    channelId: { type: mongoose.ObjectId, ref: "Channel", required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 }, // shown as the sender
    // SHA-256 of the secret token. The token itself is shown to the admin once and never saved,
    // so a copy of the database can't be used to post messages.
    tokenHash: { type: String, required: true, unique: true },
    createdBy: { type: mongoose.ObjectId, ref: "User", required: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false }
);

webhookSchema.index({ workspaceId: 1 });

export default mongoose.model("Webhook", webhookSchema);
