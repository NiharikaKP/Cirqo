import { memo } from "react";
import { formatTime } from "../lib/format";
import Avatar from "./Avatar";

// memo: when a new message arrives, the messages that didn't change are not rendered again.
// compact = same sender as the message above, so name and avatar are left out.
const Message = memo(function Message({ message, compact }) {
  // A deleted account has no sender any more.
  const name = message.senderId?.name || "Deleted user";

  return (
    <li className={`group relative pl-12.5 ${compact ? "mt-0.5" : "mt-4"}`}>
      {compact ? (
        <time
          dateTime={message.createdAt}
          className="absolute top-1 left-0 w-10.5 text-center text-[0.6875rem] text-ink-soft opacity-0 group-hover:opacity-100"
        >
          {formatTime(message.createdAt).replace(/ .*/, "")}
        </time>
      ) : (
        <>
          <span className="absolute top-0.5 left-0">
            <Avatar name={name} url={message.senderId?.avatar} size={38} />
          </span>
          <p className="flex items-baseline gap-2">
            <span className="min-w-0 truncate font-semibold">{name}</span>
            <time dateTime={message.createdAt} className="shrink-0 text-sm text-ink-soft">
              {formatTime(message.createdAt)}
            </time>
          </p>
        </>
      )}
      <p className="max-w-[75ch] wrap-anywhere whitespace-pre-wrap">{message.text}</p>
    </li>
  );
});

export default Message;
