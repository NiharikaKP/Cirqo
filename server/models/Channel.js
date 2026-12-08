import mongoose from "mongoose";

const channelSchema = new mongoose.Schema(
  {
    workspaceId: { type: mongoose.ObjectId, ref: "Workspace", required: true },
    name: { type: String, default: "" }, // empty for DMs
    type: { type: String, enum: ["public", "private", "dm"], required: true },
    members: [
      {
        _id: false,
        userId: { type: mongoose.ObjectId, ref: "User", required: true },
        lastReadAt: { type: Date, default: Date.now },
      },
    ],
    // "<smallerUserId>:<largerUserId>", only set for DMs. sparse = channels without it are ignored.
    dmKey: { type: String, unique: true, sparse: true },
    createdBy: { type: mongoose.ObjectId, ref: "User", required: true },
    topic: { type: String, default: "", maxlength: 250 }, // set with /topic, shown in the header
  },
  { timestamps: true, versionKey: false }
);

// No two channels with the same name in one workspace. The filter skips DMs (their name is empty).
channelSchema.index(
  { workspaceId: 1, name: 1 },
  { unique: true, partialFilterExpression: { name: { $gt: "" } } }
);

// Makes "all DMs and private channels of this user" fast.
channelSchema.index({ "members.userId": 1 });

export default mongoose.model("Channel", channelSchema);
