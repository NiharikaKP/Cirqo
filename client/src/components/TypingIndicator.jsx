import { useChatStore } from "../store/chatStore";

// The line above the composer. Its height is fixed, so the messages don't jump.
export default function TypingIndicator() {
  const typing = useChatStore((state) => state.typing);
  const connected = useChatStore((state) => state.connected);

  return (
    <p role="status" className="h-7 truncate px-6 text-sm leading-7 text-ink-soft">
      {connected ? describe(Object.values(typing)) : "Connecting…"}
    </p>
  );
}

function describe(names) {
  if (names.length === 0) return "";
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return "Several people are typing…";
}
