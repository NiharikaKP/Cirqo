// The slash commands shown in the composer's "/" menu. The server (services/commands.js) runs them
// and has the same list in its /help answer.
export const COMMANDS = [
  { name: "help", hint: "", description: "Show what Cirqo Bot can do" },
  { name: "summarize", hint: "", description: "Catch me up on the last 24 hours, only for you" },
  { name: "ask", hint: "<question>", description: "Ask a question about this workspace's messages" },
  { name: "poll", hint: '"Question" "Option 1" "Option 2"', description: "Start a poll with 2 to 6 options" },
  { name: "remind", hint: "me in 20 minutes <text>", description: "Get a DM from Cirqo Bot later (or: me at 17:30)" },
  { name: "topic", hint: "<text>", description: "Set the topic of this conversation" },
  { name: "shrug", hint: "<text>", description: "Add ¯\_(ツ)_/¯ to your message" },
  { name: "meet", hint: "google | teams", description: "Start a video meeting" },
];

// "/po" while the cursor is still in the first word → "po". Anything else → null (menu closed).
export function findCommandQuery(text, cursor) {
  const match = text.match(/^\/(\S*)$/);
  if (!match || cursor !== text.length) return null;
  return match[1].toLowerCase();
}

// Text that starts with "/" is a command. A leading space sends it as a normal message.
export function isCommand(text) {
  return text.startsWith("/");
}

// "/meet google" → "google_meet", "/meet teams" → "teams". These are run in the browser,
// because Google's sign-in popup and the Teams page must open from a click or key press.
export function meetCommandProvider(text) {
  const match = text.trim().match(/^\/meet\s+(google|teams)$/i);
  if (!match) return null;
  return match[1].toLowerCase() === "google" ? "google_meet" : "teams";
}
