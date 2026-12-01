import { create } from "zustand";
import api, { getErrorMessage } from "../lib/api";

const emptyState = {
  workspaces: null, // all my workspaces. null = not loaded yet
  workspacesError: "",

  // The workspace that is open right now
  workspaceId: null,
  status: "loading", // "loading" | "ready" | "error"
  error: "",
  channels: [],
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
    set({ workspaceId, status: "loading", error: "", channels: [], members: [], onlineIds: [] });
    await get().refresh();
  },

  // Loads the open workspace again, e.g. after the connection was lost.
  async refresh() {
    const { workspaceId } = get();
    if (!workspaceId) return;
    get().refreshOnline();
    try {
      const [channels, members] = await Promise.all([
        api.get(`/workspaces/${workspaceId}/channels`),
        api.get(`/workspaces/${workspaceId}/members`),
      ]);
      // The user may have switched workspace while we were waiting.
      if (get().workspaceId !== workspaceId) return;
      set({ status: "ready", channels: channels.data, members: members.data });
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

  // Adds a channel, or replaces the one we already have. The list stays sorted by name.
  saveChannel(channel) {
    const others = get().channels.filter((item) => item._id !== channel._id);
    const channels = [...others, channel].sort((a, b) => a.name.localeCompare(b.name));
    set({ channels });
  },

  // Socket event presence:update
  setOnline(userId, online) {
    const others = get().onlineIds.filter((id) => id !== userId);
    set({ onlineIds: online ? [...others, userId] : others });

    // Somebody we don't know: they just joined this workspace.
    if (online && !get().members.some((member) => member._id === userId)) get().refresh();
  },
}));
