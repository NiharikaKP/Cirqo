import HttpError from "./HttpError.js";

// Anything that is not a string becomes "". This also blocks NoSQL injection
// such as { "email": { "$gt": "" } }.
export function asText(value) {
  return typeof value === "string" ? value : "";
}

// Returns the id if it looks like a MongoDB id (24 hex characters), otherwise throws a 400.
export function asId(value, label) {
  if (!/^[0-9a-f]{24}$/i.test(asText(value))) throw new HttpError(400, `Invalid ${label} id`);
  return value;
}
