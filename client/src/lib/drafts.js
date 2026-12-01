// Unsent text per channel (channelId → text), so switching channels doesn't lose it.
// Kept in memory only: gone after a page reload, and cleared on logout.
export const drafts = new Map();
