// A mention is "@" + a person's name without spaces, e.g. "@RiyaSharma" for "Riya Sharma".
// Upper and lower case don't matter. The client has the same rule in client/src/lib/mentions.js.

// Letters, digits and "_". A mention must not touch one of these on either side,
// so "@Riya" does not match inside "@RiyaSharma", and "me@RiyaSharma.com" is not a mention.
const WORD_CHAR = "[\\p{L}\\p{N}_]";

function mentionKey(name) {
  return name.replace(/\s+/g, "").toLowerCase();
}

// Special regex characters in a name (like "." or "+") must be matched literally.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// people = [{ _id, name }]. Returns the ids of the people mentioned in the text.
export function findMentionedIds(text, people) {
  if (!text.includes("@") || people.length === 0) return [];

  // Two people can have the same name. Then both are mentioned.
  const idsByKey = new Map();
  for (const person of people) {
    const key = mentionKey(person.name);
    idsByKey.set(key, [...(idsByKey.get(key) || []), person._id.toString()]);
  }

  // One regex for everybody: @(riyasharma|kabirkhan|...)
  const names = [...idsByKey.keys()].map(escapeRegex).join("|");
  const pattern = new RegExp(`(?<!${WORD_CHAR})@(${names})(?!${WORD_CHAR})`, "giu");

  const ids = new Set();
  for (const match of text.matchAll(pattern)) {
    for (const id of idsByKey.get(match[1].toLowerCase()) || []) ids.add(id);
  }
  return [...ids];
}
