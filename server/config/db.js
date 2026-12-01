import mongoose from "mongoose";

export async function connectDB() {
  // Fail after 10s instead of the default 30s, so a wrong URI is noticed quickly.
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
}
