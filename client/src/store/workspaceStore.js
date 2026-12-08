import { create } from "zustand";
import api, { getErrorMessage } from "../lib/api";
import { emit } from "../lib/socket";

const emptyState = {
  workspaces: null, // all my workspaces. null = not loaded yet
  workspacesError: "",

  // The workspace that is open right now
  workspaceId: null,
  status: "loading", // "loading" | "ready" | "error"
  error: "",
  channels: [],
  dms: [], // channels of type "dm", with otherUser
  members: [],
  onlineIds: [],
};

// Actions that change something on the server throw on failure.
// The form that called them shows the message with getErrorMessage.
export const useWorkspaceStore = create((set, get) => ({
  ...emptyState,

  reset: () => set(emptyState),

  async loadWorkspaces() {
    set({ workspacesError: "" });
    try {
      const { data } = await api.get("/workspaces");
      set({ workspaces: data });
    } catch (error) {
      set({ workspacesError: getErrorMessage(error) });
    }
  },

  // Loads everything the sidebar needs.
  async openWorkspace(workspaceId) {
    set({ workspaceId, status: "loading", error: "", channels: [], dms: [], members: [], onlineIds: [] });
    await get().refresh();
  },

  // Loads the open workspace again, e.g. after the connection was lost.
  async refresh() {
    const { workspaceId } = get();
    if (!workspaceId) return;
    get().refreshOnline();
    try {
      const [channels, dms, members] = await Promise.all([
        api.get(`/workspaces/${workspaceId}/channels`),
        api.get("/dms", { params: { workspaceId } }),
        api.get(`/workspaces/${workspaceId}/members`),
      ]);
      // The user may have switched workspace while we were waiting.
      if (get().workspaceId !== workspaceId) return;
      set({
        status: "ready",
        channels: channels.data,
        dms: sortDms(dms.data),
        members: members.data,
      });
    } catch (error) {
      if (get().workspaceId !== workspaceId) return;
      // A failed refresh in the background must not replace a working screen.
      if (get().status !== "ready") set({ status: "error", error: getErrorMessage(error) });
    }
  },

  // Separate from the slower requests above: if this answer had to wait for them, it would
  // overwrite a newer presence:update event with an old list.
  async refreshOnline() {
    const { workspaceId } = get();
    if (!workspaceId) return;
    try {
      const { data } = await api.get("/presence", { params: { workspaceId } });
      if (get().workspaceId === workspaceId) set({ onlineIds: data });
    } catch {
      // Dots are not worth an error message. The next event or reconnect corrects them.
    }
  },

  async createWorkspace(name) {
    const { data } = await api.post("/workspaces", { name });
    get().addWorkspace(data);
    return data;
  },

  async joinWorkspace(inviteCode) {
    const { data } = await api.post(`/workspaces/join/${encodeURIComponent(inviteCode)}`);
    get().addWorkspace(data);
    return data;
  },

  addWorkspace(workspace) {
    const others = get().workspaces.filter((item) => item._id !== workspace._id);
    set({ workspaces: [...others, workspace] });
  },

  async getInviteCode() {
    const { data } = await api.get(`/workspaces/${get().workspaceId}`);
    return data.inviteCode;
  },

  async createChannel(name, type) {
    const { data } = await api.post(`/workspaces/${get().workspaceId}/channels`, { name, type });
    get().saveChannel(data);
    return data;
  },

  async joinChannel(channelId) {
    const { data } = await api.post(`/channels/${channelId}/join`);
    get().saveChannel(data);
  },

  async leaveChannel(channelId) {
    await api.post(`/channels/${channelId}/leave`);
    await get().refresh(); // a private channel disappears, a public one becomes "not joined"
  },

  // Finds the conversation with this person, or starts it.
  async openDm(userId) {
    const { data } = await api.post("/dms", { workspaceId: get().workspaceId, userId });
    get().saveChannel(data);
    return data;
  },

  // Private channels only.
  async addPerson(channelId, userId) {
    const { data } = await api.post(`/channels/${channelId}/members`, { userId });
    get().saveChannel(data);
  },

  // Adds a channel or DM, or replaces the one we already have. The lists stay sorted by name.
  saveChannel(channel) {
    if (channel.type === "dm") {
      const otherDms = get().dms.filter((item) => item._id !== channel._id);
      return set({ dms: sortDms([...otherDms, channel]) });
    }
    const others = get().channels.filter((item) => item._id !== channel._id);
    const channels = [...others, channel].sort((a, b) => a.name.localeCompare(b.name));
    set({ channels });
  },

  // Socket event channel:new
  addChannel(channel) {
    const { workspaceId, channels, dms, members } = get();
    // We may know it already, e.g. because we created it in this tab.
    if ([...channels, ...dms].some((item) => item._id === channel._id)) return;

    // A DM belongs to every workspace that the other person is in, a channel only to its own.
    const belongsHere =
      channel.type === "dm"
        ? members.some((member) => member._id === channel.otherUser._id)
        : channel.workspaceId === workspaceId;
    if (belongsHere) get().saveChannel(channel);
  },

  // Socket event channel:updated (the topic changed).
  updateChannel({ channelId, topic }) {
    const update = (item) => (item._id === channelId ? { ...item, topic } : item);
    set({ channels: get().channels.map(update), dms: get().dms.map(update) });
  },

  // Webhooks (workspace admins). The token is only returned once, when it is created.
  async listWebhooks() {
    const { data } = await api.get(`/workspaces/${get().workspaceId}/webhooks`);
    return data;
  },

  async createWebhook(channelId, name) {
    const { data } = await api.post(`/workspaces/${get().workspaceId}/webhooks`, { channelId, name });
    return data;
  },

  async deleteWebhook(webhookId) {
    await api.delete(`/workspaces/${get().workspaceId}/webhooks/${webhookId}`);
  },

  // Socket event unread:update
  addUnread(channelId) {
    get().setUnread(channelId, (count) => count + 1);
  },

  // Tells the server that I have read everything in this channel.
  markRead(channelId) {
    // First here, then on the server: a message that arrives in between must count as unread.
    get().setUnread(channelId, () => 0);
    // Catch me up starts from lastReadAt, so the next visit must not summarise these again.
    const lastReadAt = new Date().toISOString();
    const update = (item) => (item._id === channelId && item.isMember ? { ...item, lastReadAt } : item);
    set({ channels: get().channels.map(update), dms: get().dms.map(update) });
    // Without a connection it stays unread on the server, and reconnecting loads the real count.
    emit("channel:read", { channelId }).catch(() => {});
  },

  setUnread(channelId, change) {
    const update = (item) =>
      item._id === channelId && item.isMember ? { ...item, unreadCount: change(item.unreadCount) } : item;
    set({ channels: get().channels.map(update), dms: get().dms.map(update) });
  },

  // Socket event presence:update
  setOnline(userId, online) {
    const others = get().onlineIds.filter((id) => id !== userId);
    set({ onlineIds: online ? [...others, userId] : others });

    // Somebody we don't know: they just joined this workspace.
    if (online && !get().members.some((member) => member._id === userId)) get().refresh();
  },
}));

function sortDms(dms) {
  return [...dms].sort((a, b) => a.otherUser.name.localeCompare(b.otherUser.name));
}
