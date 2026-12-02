// A mention is "@" + a person's name without spaces, e.g. "@RiyaSharma" for "Riya Sharma".
// Upper and lower case don't matter. The server uses the same rule (server/utils/mentions.js).

// A mention must not touch a letter, digit or "_" on either side ("me@RiyaSharma.com" is no mention).
const WORD_CHAR = "[\\p{L}\\p{N}_]";

export function mentionToken(name) {
  return `@${name.replace(/\s+/g, "")}`;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Building the regex for a whole workspace takes a moment, so we keep the last one.
let cached = { people: null, pattern: null, idsByKey: null };

function matcherFor(people) {
  if (cached.people !== people) {
    const idsByKey = new Map();
    for (const person of people) {
      const key = mentionToken(person.name).slice(1).toLowerCase();
      idsByKey.set(key, [...(idsByKey.get(key) || []), person._id]);
    }
    const names = [...idsByKey.keys()].map(escapeRegex).join("|");
    const pattern = names ? new RegExp(`(?<!${WORD_CHAR})@(${names})(?!${WORD_CHAR})`, "giu") : null;
    cached = { people, pattern, idsByKey };
  }
  return cached;
}

// Splits a message text into plain strings and mentions: ["hi ", { text: "@Riya", ids: [...] }, "!"]
export function splitMentions(text, people) {
  const { pattern, idsByKey } = matcherFor(people);
  if (!pattern || !text.includes("@")) return [text];

  const parts = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ text: match[0], ids: idsByKey.get(match[1].toLowerCase()) });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// While typing: is there an "@abc" right before the cursor? Returns { query, start } or null.
// start = position of the "@", so the whole "@abc" can be replaced by the chosen name.
export function findMentionQuery(text, cursor) {
  const match = /(?:^|\s)@([^\s@]{0,30})$/u.exec(text.slice(0, cursor));
  if (!match) return null;
  return { query: match[1], start: cursor - match[1].length - 1 };
}
