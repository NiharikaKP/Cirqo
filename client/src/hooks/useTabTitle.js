import { useEffect } from "react";
import { useWorkspaceStore } from "../store/workspaceStore";
import { useTabVisible } from "./useTabVisible";

// "(3) Cirqo" in the browser tab while there are unread messages.
export function useTabTitle(openChannelId) {
  const visible = useTabVisible();
  const total = useWorkspaceStore(({ channels, dms }) => {
    let sum = 0;
    for (const channel of [...channels, ...dms]) {
      // What I'm looking at is about to be marked as read. Don't make the title blink.
      if (!visible || channel._id !== openChannelId) sum += channel.unreadCount;
    }
    return sum;
  });

  useEffect(() => {
    document.title = total > 0 ? `(${total}) Cirqo` : "Cirqo";
    return () => {
      document.title = "Cirqo";
    };
  }, [total]);
}
