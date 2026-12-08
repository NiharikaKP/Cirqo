import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false = never returned by queries unless we ask with .select("+passwordHash").
    // Not required: people who signed up with Google have no password.
    passwordHash: { type: String, select: false },
    // Google's id for the person ("sub" in the ID token). sparse: many users have none.
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String, default: "" },
  },
  { timestamps: true }
);

// Second safety net: strip private fields whenever a user is turned into JSON.
userSchema.set("toJSON", {
  transform(doc, json) {
    delete json.passwordHash;
    delete json.googleId;
    delete json.__v;
    return json;
  },
});

export default mongoose.model("User", userSchema);
