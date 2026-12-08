import { PROVIDERS } from "../lib/meetings";
import { VideoIcon } from "./icons";

// A Google Meet or Teams meeting: started with the Meet button, or a meeting link in a normal message.
export default function MeetingCard({ provider, url, title }) {
  const providerName = PROVIDERS[provider].name;
  return (
    <div className="mt-1 flex max-w-md items-center gap-3 rounded-2xl border border-line p-3 pl-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-raised text-link">
        <VideoIcon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{title || `${providerName} meeting`}</p>
        <p className="truncate text-sm text-ink-soft">{providerName}</p>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Join ${title || "the meeting"} on ${providerName} (opens in a new tab)`}
        className="press shrink-0 rounded-full bg-accent px-5 py-2 font-semibold text-on-accent hover:bg-accent-hover"
      >
        Join
      </a>
    </div>
  );
}
