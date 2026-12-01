import { randomInt } from "node:crypto";
import mongoose from "mongoose";

const CODE_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

// 8 random characters. crypto (not Math.random) so nobody can guess the next code.
function createInviteCode() {
  return Array.from({ length: 8 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
}

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    ownerId: { type: mongoose.ObjectId, ref: "User", required: true },
    members: [
      {
        _id: false,
        userId: { type: mongoose.ObjectId, ref: "User", required: true },
        role: { type: String, enum: ["admin", "member"], default: "member" },
      },
    ],
    inviteCode: { type: String, required: true, unique: true, default: createInviteCode },
  },
  { timestamps: true, versionKey: false }
);

// Makes "all workspaces of this user" fast.
workspaceSchema.index({ "members.userId": 1 });

export default mongoose.model("Workspace", workspaceSchema);
