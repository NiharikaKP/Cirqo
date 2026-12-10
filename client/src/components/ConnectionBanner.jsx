import { useChatStore } from "../store/chatStore";

// A strip at the top of the chat while the live connection is down (e.g. Render waking up).
// It fades in after a second (.connection-banner in index.css), so a quick reconnect never shows it.
export default function ConnectionBanner() {
  const connected = useChatStore((state) => state.connected);
  if (connected) return null;

  return (
    <p
      role="status"
      className="connection-banner border-b border-line bg-raised px-5 py-2 text-center text-sm text-ink-soft"
    >
      Connecting to the server… New messages will appear when the connection is back.
    </p>
  );
}
