import { create } from "zustand";
import api, { getErrorMessage } from "../lib/api";
import { emit } from "../lib/socket";
import { useAuthStore } from "./authStore";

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
  editingId: null, // the message I am editing
  // The thread open on the right: { parentId, parent, replies, status, error }, or null.
  // It always belongs to the open channel, so it is reset together with it.
  thread: null,
  // Answers from Cirqo Bot that only I can see (/help, /ask…). Never saved: gone when the channel closes.
  ephemerals: [],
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
    get().loadThread(); // after a reconnect the thread may have missed replies too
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

  // parentId is only set for a thread reply.
  async sendMessage(channelId, text, attachments, parentId) {
    const { message } = await emit("message:send", { channelId, text, attachments, parentId });
    // We also receive our own message:new. addMessage ignores whichever comes second.
    get().addMessage(message);
  },

  // A slash command. The answer comes back as message:ephemeral or as a normal message.
  // utcOffset lets the server understand "/remind me at 17:30" in my own time zone.
  async runCommand(channelId, text) {
    await emit("command:run", { channelId, text, utcOffset: -new Date().getTimezoneOffset() });
  },

  // Socket event message:ephemeral. A newer one with the same _id replaces "thinking…".
  addEphemeral(ephemeral) {
    if (ephemeral.channelId !== get().channelId) return;
    const others = get().ephemerals.filter((item) => item._id !== ephemeral._id);
    const index = get().ephemerals.findIndex((item) => item._id === ephemeral._id);
    // Replacing keeps its place in the list, so the answer doesn't jump.
    const ephemerals = index === -1 ? [...others, ephemeral] : get().ephemerals.map((item, i) => (i === index ? ephemeral : item));
    set({ ephemerals });
  },

  dismissEphemeral(id) {
    set({ ephemerals: get().ephemerals.filter((item) => item._id !== id) });
  },

  // option = index of the poll option. The server sends message:updated to everyone, me included.
  async votePoll(message, option) {
    const { poll } = await emit("poll:vote", { messageId: message._id, option });
    get().patchMessage(message._id, { poll });
  },

  // Socket event message:new. A reply goes to the open thread (if it is that thread), never to the list.
  addMessage(message) {
    const { channelId, parentId, senderId } = message;
    if (channelId !== get().channelId) return;

    const { thread } = get();
    if (!parentId) set({ messages: merge(get().messages, [message]) });
    else if (thread?.parentId === parentId) set({ thread: { ...thread, replies: merge(thread.replies, [message]) } });
    get().setTyping({ channelId, userId: senderId._id, typing: false }); // they just sent it
  },

  async openThread(parentId) {
    set({ thread: { parentId, parent: null, replies: [], status: "loading", error: "" } });
    await get().loadThread();
  },

  closeThread(parentId) {
    if (get().thread?.parentId === parentId) set({ thread: null });
  },

  // Loads the parent and all replies. Also called after a reconnect.
  async loadThread() {
    const { channelId, thread } = get();
    if (!thread) return;
    const { parentId } = thread;

    try {
      const { data } = await api.get(`/messages/${parentId}/replies`);
      const current = get().thread;
      if (current?.parentId !== parentId) return; // closed or another thread opened meanwhile
      if (data.parent.channelId !== channelId) throw new Error("This thread belongs to another channel");

      // Keep replies that arrived live while we were loading.
      const lastId = data.replies[data.replies.length - 1]?._id || parentId;
      const newer = current.replies.filter((reply) => reply._id > lastId);
      set({ thread: { ...current, parent: data.parent, replies: merge(data.replies, newer), status: "ready" } });
    } catch (error) {
      const current = get().thread;
      if (current?.parentId !== parentId || current.status === "ready") return;
      const message = error.response ? getErrorMessage(error) : error.message;
      set({ thread: { ...current, status: "error", error: message } });
    }
  },

  // A message of the open channel or thread, or undefined.
  findMessage(messageId) {
    const { messages, thread } = get();
    if (thread?.parent?._id === messageId) return thread.parent;
    return messages.find((item) => item._id === messageId) || thread?.replies.find((item) => item._id === messageId);
  },

  setEditing: (editingId) => set({ editingId }),

  // Arrow up in an empty composer: edit my newest message.
  editLast() {
    const myId = useAuthStore.getState().user?._id;
    const last = get().messages.findLast(
      (item) => item.senderId?._id === myId && !item.deletedAt && (!item.type || item.type === "text")
    );
    if (last) set({ editingId: last._id });
  },

  async editMessage(messageId, text) {
    const { message } = await emit("message:edit", { messageId, text });
    get().updateMessage(message);
  },

  async deleteMessage(message) {
    await emit("message:delete", { messageId: message._id });
    get().removeMessage({ messageId: message._id, parentId: message.parentId });
  },

  // Shows my reaction right away and takes it back if the server refuses it.
  async toggleReaction(message, emoji) {
    const messageId = message._id;
    const before = message.reactions;
    const expected = withToggled(before, emoji, useAuthStore.getState().user?._id);
    get().setReactions({ messageId, reactions: expected });
    try {
      await emit("reaction:toggle", { messageId, emoji });
    } catch (error) {
      // Only if nothing newer from the server has replaced it in the meantime.
      const current = get().findMessage(messageId);
      if (current?.reactions === expected) get().setReactions({ messageId, reactions: before });
      throw error;
    }
  },

  // Socket event message:updated. We only have the messages of the open channel and thread.
  // When a reply is added or deleted, this brings the parent's new replyCount.
  updateMessage(message) {
    get().patchMessage(message._id, message);
  },

  // Socket event message:deleted. A deleted reply leaves its thread. A deleted top-level message
  // stays as "This message was deleted", because others may have replied to it.
  removeMessage({ messageId, parentId }) {
    const { thread } = get();
    if (parentId && thread) {
      set({ thread: { ...thread, replies: thread.replies.filter((item) => item._id !== messageId) } });
    } else {
      get().patchMessage(messageId, { text: "", attachments: [], deletedAt: new Date().toISOString() });
    }
    if (get().editingId === messageId) set({ editingId: null });
  },

  // Socket event reaction:updated
  setReactions({ messageId, reactions }) {
    get().patchMessage(messageId, { reactions });
  },

  // Only the changed message becomes a new object, so only that one is rendered again.
  // The same message can be in the list and in the thread (the parent), so both are updated.
  patchMessage(messageId, changes) {
    const patch = (item) => (item._id === messageId ? { ...item, ...changes } : item);
    const { messages, thread } = get();
    set({
      messages: messages.map(patch),
      thread: thread && { ...thread, parent: thread.parent && patch(thread.parent), replies: thread.replies.map(patch) },
    });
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

// Same rule as on the server: add me, or remove me if I'm in, and drop empty emojis.
function withToggled(reactions, emoji, myId) {
  if (!reactions.some((item) => item.emoji === emoji)) return [...reactions, { emoji, userIds: [myId] }];

  return reactions
    .map((item) => {
      if (item.emoji !== emoji) return item;
      const others = item.userIds.filter((id) => id !== myId);
      const wasIn = others.length < item.userIds.length;
      return { emoji, userIds: wasIn ? others : [...others, myId] };
    })
    .filter((item) => item.userIds.length > 0);
}

// Puts two lists together, oldest first (ids grow over time). If a message is in both,
// the newer version wins: an edit may arrive live while an older list is still loading.
function merge(first, second) {
  const byId = new Map();
  for (const message of [...first, ...second]) {
    const known = byId.get(message._id);
    if (!known || message.updatedAt > known.updatedAt) byId.set(message._id, message);
  }
  return [...byId.values()].sort((a, b) => (a._id < b._id ? -1 : 1));
}

function clearTypingTimers() {
  for (const timer of typingTimers.values()) clearTimeout(timer);
  typingTimers.clear();
}
