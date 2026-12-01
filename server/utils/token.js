import jwt from "jsonwebtoken";

export function createToken(userId) {
  return jwt.sign({ userId: userId.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// Returns the userId inside the token, or null if it is missing, invalid or expired.
export function readToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    return payload.userId;
  } catch {
    return null;
  }
}
