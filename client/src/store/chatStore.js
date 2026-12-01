import { create } from "zustand";
import api, { getErrorMessage } from "../lib/api";
import { emit } from "../lib/socket";

const PAGE_SIZE = 30;
const TYPING_EXPIRES = 5000; // if "typing:stop" never arrives, forget about it after this time

const emptyChat = {
  channelId: null, // the channel that is open right now
  messages: [], // oldest first
  status: "loading", // "loading" | "ready" | "error"
  error: "",
  hasMore: false, // are there older messages on the server?
  olderStatus: "idle", // "idle" | "loading" | "error"
  typing: {}, // { userId: name } of people typing in this channel
};

const typingTimers = new Map(); // userId → timer that removes them from `typing`

export const useChatStore = create((set, get) => ({
  ...emptyChat,
  connected: false, // is the socket connected?

  reset() {
    clearTypingTimers();
    set({ ...emptyChat, connected: false });
  },

  async openChannel(channelId) {
    clearTypingTimers();
    set({ ...emptyChat, channelId });
    await get().loadLatest();
  },

  closeChannel(channelId) {
    // Ignore errors: if we are offline, the server has already removed us from the room.
    emit("channel:leave", { channelId }).catch(() => {});
    if (get().channelId === channelId) {
      clearTypingTimers();
      set(emptyChat);
    }
  },

  // Joins the channel's room and loads its newest messages.
  // Also called after every (re)connect, to fetch what we missed.
  async loadLatest() {
    const { channelId } = get();
    if (!channelId) return;

    // Room first, history second: a message sent in between arrives live, so nothing is lost.
    // While offline the join fails, and we are called again as soon as we reconnect.
    await emit("channel:join", { channelId }).catch(() => {});

    try {
      const page = await fetchMessages(channelId);
      if (get().channelId !== channelId) return; // the user has opened another channel

      const current = get().messages;
      const oldestId = page[0]?._id;
      if (current.some((message) => message._id === oldestId)) {
        // The page connects to what we have, so we can keep everything.
        set({ messages: merge(current, page), status: "ready" });
      } else {
        // First load, or we missed more than one page. Keep only what is newer than the page.
        const newer = current.filter((message) => !oldestId || message._id > oldestId);
        set({ messages: merge(page, newer), status: "ready", hasMore: page.length === PAGE_SIZE });
      }
    } catch (error) {
      if (get().channelId !== channelId || get().status === "ready") return;
      set({ status: "error", error: getErrorMessage(error) });
    }
  },

  retry() {
    set({ status: "loading" });
    get().loadLatest();
  },

  // Infinite scroll: the next page of older messages.
  async loadOlder() {
    const { channelId, messages, hasMore, olderStatus } = get();
    if (!hasMore || olderStatus === "loading") return;

    set({ olderStatus: "loading" });
    try {
      const page = await fetchMessages(channelId, messages[0]._id);
      if (get().channelId !== channelId) return;
      set({
        messages: merge(page, get().messages),
        hasMore: page.length === PAGE_SIZE,
        olderStatus: "idle",
      });
    } catch {
      if (get().channelId === channelId) set({ olderStatus: "error" });
    }
  },

  async sendMessage(channelId, text) {
    const { message } = await emit("message:send", { channelId, text, attachments: [] });
    // We also receive our own message:new. addMessage ignores whichever comes second.
    get().addMessage(message);
  },

  // Socket event message:new
  addMessage(message) {
    const { channelId, parentId, senderId } = message;
    if (channelId !== get().channelId || parentId) return;
    set({ messages: merge(get().messages, [message]) });
    get().setTyping({ channelId, userId: senderId._id, typing: false }); // they just sent it
  },

  // Socket event typing:update
  setTyping({ channelId, userId, name, typing }) {
    if (channelId !== get().channelId) return;

    clearTimeout(typingTimers.get(userId));
    typingTimers.delete(userId);

    const others = { ...get().typing };
    delete others[userId];
    set({ typing: typing ? { ...others, [userId]: name } : others });

    if (typing) {
      const stop = () => get().setTyping({ channelId, userId, typing: false });
      typingTimers.set(userId, setTimeout(stop, TYPING_EXPIRES));
    }
  },
}));

async function fetchMessages(channelId, before) {
  const { data } = await api.get(`/channels/${channelId}/messages`, {
    params: { limit: PAGE_SIZE, before },
  });
  return data;
}

// Puts two lists together without duplicates, oldest first (ids grow over time).
function merge(first, second) {
  const byId = new Map();
  for (const message of [...first, ...second]) byId.set(message._id, message);
  return [...byId.values()].sort((a, b) => (a._id < b._id ? -1 : 1));
}

function clearTypingTimers() {
  for (const timer of typingTimers.values()) clearTimeout(timer);
  typingTimers.clear();
}
