import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false = never returned by queries unless we ask with .select("+passwordHash")
    passwordHash: { type: String, required: true, select: false },
    avatar: { type: String, default: "" },
  },
  { timestamps: true }
);

// Second safety net: strip the hash whenever a user is turned into JSON.
userSchema.set("toJSON", {
  transform(doc, json) {
    delete json.passwordHash;
    delete json.__v;
    return json;
  },
});

export default mongoose.model("User", userSchema);
