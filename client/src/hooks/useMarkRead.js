import { useEffect } from "react";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import { useTabVisible } from "./useTabVisible";

const DELAY = 400; // a burst of messages becomes one request

// Marks the open channel as read, but only while the user can really see it.
export function useMarkRead(channel) {
  const markRead = useWorkspaceStore((state) => state.markRead);
  const loaded = useChatStore((state) => state.status === "ready" && state.connected);
  const visible = useTabVisible();

  const shouldMark = visible && loaded && channel.isMember && channel.unreadCount > 0;

  useEffect(() => {
    if (!shouldMark) return;
    const timer = setTimeout(() => markRead(channel._id), DELAY);
    return () => clearTimeout(timer);
  }, [shouldMark, channel._id, markRead]);
}
