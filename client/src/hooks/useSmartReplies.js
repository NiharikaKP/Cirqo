import { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";

const WAIT = 1000; // ms after the newest message arrives, so a burst of messages makes one request
const cache = new Map(); // newest message id → its suggestions, so going back to a channel costs nothing

// Up to 3 suggested answers to the newest message of the open channel.
// Only asked for when that message is from someone else. Any error = no suggestions (never a toast).
export function useSmartReplies(channel, enabled) {
  const myId = useAuthStore((state) => state.user?._id);
  const newest = useChatStore((state) =>
    state.channelId === channel._id && state.status === "ready" ? state.messages[state.messages.length - 1] : null
  );
  const answerable = newest && !newest.deletedAt && newest.senderId?._id !== myId;
  const newestId = enabled && answerable ? newest._id : null;
  const [result, setResult] = useState({ id: null, replies: [] });

  useEffect(() => {
    if (!newestId || cache.has(newestId)) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/ai/smart-replies/${channel._id}`, { signal: controller.signal });
        cache.set(newestId, data.replies);
        setResult({ id: newestId, replies: data.replies });
      } catch {
        // AI down, too slow, rate limited or aborted: the chips simply don't appear.
      }
    }, WAIT);
    // A newer message came in (or the channel closed) before we got an answer: ask again for that one.
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [newestId, channel._id]);

  if (!newestId) return [];
  if (cache.has(newestId)) return cache.get(newestId);
  return result.id === newestId ? result.replies : [];
}
