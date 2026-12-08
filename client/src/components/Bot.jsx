import { BotIcon } from "./icons";

// Cirqo Bot and webhook bots: an ice blue face instead of initials (ice blue = AI and the bot).
export function BotAvatar({ size = 38 }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-ai text-on-ai"
    >
      <BotIcon size={Math.round(size * 0.55)} />
    </span>
  );
}

// Next to the name, so nobody mistakes a bot for a person.
export function BotBadge() {
  return <span className="shrink-0 rounded-md bg-ai px-1.5 text-xs leading-5 font-semibold text-on-ai">Bot</span>;
}
