import { useEffect } from "react";
import { showMentionToast } from "../components/MentionToast";
import { drafts, fileDrafts } from "../lib/drafts";
import { connectSocket, disconnectSocket } from "../lib/socket";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";

const RETRY_DELAY = 3000;

// Opens the socket while the user is logged in and passes every server event to a store.
export function useRealtime() {
  useEffect(() => {
    const socket = connectSocket();
    let connectedBefore = false;
    let retryTimer;

    socket.on("connect", () => {
      useChatStore.setState({ connected: true });
      // The server forgets our rooms when the connection drops, and we may have missed events.
      useChatStore.getState().loadLatest();
      if (connectedBefore) useWorkspaceStore.getState().refresh();
      else useWorkspaceStore.getState().refreshOnline();
      connectedBefore = true;
    });

    socket.on("disconnect", () => useChatStore.setState({ connected: false, typing: {} }));

    socket.on("connect_error", (error) => {
      if (error.data?.status === 401) {
        useAuthStore.getState().logout();
      } else if (!socket.active) {
        // Socket.IO retries on its own when the network fails, but not when the server refused us.
        retryTimer = setTimeout(() => socket.connect(), RETRY_DELAY);
      }
    });

    socket.on("message:new", (message) => useChatStore.getState().addMessage(message));
    socket.on("message:updated", (message) => useChatStore.getState().updateMessage(message));
    socket.on("message:deleted", (deleted) => useChatStore.getState().removeMessage(deleted));
    socket.on("reaction:updated", (update) => useChatStore.getState().setReactions(update));
    socket.on("channel:new", (channel) => useWorkspaceStore.getState().addChannel(channel));
    socket.on("channel:updated", (update) => useWorkspaceStore.getState().updateChannel(update));
    socket.on("message:ephemeral", (ephemeral) => useChatStore.getState().addEphemeral(ephemeral));
    socket.on("unread:update", ({ channelId }) => useWorkspaceStore.getState().addUnread(channelId));
    socket.on("mention:new", showMentionToast);
    socket.on("typing:update", (update) => {
      // Our own second tab also sends typing events. Don't show our own name.
      if (update.userId !== useAuthStore.getState().user?._id) useChatStore.getState().setTyping(update);
    });
    socket.on("presence:update", ({ userId, online }) => {
      useWorkspaceStore.getState().setOnline(userId, online);
    });

    // Runs on logout: the next user must not see anything of the previous one.
    return () => {
      clearTimeout(retryTimer);
      disconnectSocket();
      drafts.clear();
      fileDrafts.clear();
      useChatStore.getState().reset();
      useWorkspaceStore.getState().reset();
    };
  }, []);
}
