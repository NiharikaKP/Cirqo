import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    channelId: { type: mongoose.ObjectId, ref: "Channel", required: true },
    workspaceId: { type: mongoose.ObjectId, ref: "Workspace", required: true },
    senderId: { type: mongoose.ObjectId, ref: "User", required: true },
    text: { type: String, default: "", maxlength: 4000 },
    attachments: [{ _id: false, url: String, name: String, kind: String, size: Number }],
    reactions: [{ _id: false, emoji: String, userIds: [{ type: mongoose.ObjectId, ref: "User" }] }],
    parentId: { type: mongoose.ObjectId, ref: "Message", default: null }, // null = top-level
    replyCount: { type: Number, default: 0 },
    mentions: [{ type: mongoose.ObjectId, ref: "User" }],
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    // 768 numbers used by semantic search (Phase 4). Big, so queries skip it unless asked.
    embedding: { type: [Number], select: false, default: undefined },
    // "text" = normal message, "system" = e.g. a topic change, "poll" and "meeting" = shown as cards.
    type: { type: String, enum: ["text", "system", "poll", "meeting"], default: "text" },
    botName: { type: String, default: "" }, // a webhook posts as Cirqo Bot under its own name
    // Polls: the question and the options are also written in `text`, so search, Catch me up and
    // moderation work on polls without knowing about them. userIds = who voted for that option.
    poll: {
      type: { _id: false, options: [{ _id: false, text: String, userIds: [{ type: mongoose.ObjectId, ref: "User" }] }] },
      default: undefined,
    },
    meeting: {
      type: {
        _id: false,
        provider: { type: String, enum: ["google_meet", "teams"] },
        url: String,
        title: String,
        startedBy: { type: mongoose.ObjectId, ref: "User" },
      },
      default: undefined,
    },
  },
  { timestamps: true, versionKey: false }
);

messageSchema.index({ channelId: 1, _id: -1 }); // newest messages of a channel
messageSchema.index({ parentId: 1, _id: 1 }); // replies of a message
messageSchema.index({ text: "text" }); // keyword search

// A message we just created still has every field in memory, so strip it here too.
messageSchema.set("toJSON", {
  transform(doc, json) {
    delete json.embedding;
    return json;
  },
});

export default mongoose.model("Message", messageSchema);
