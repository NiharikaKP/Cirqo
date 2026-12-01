import Avatar from "./Avatar";

export default function MessageList({ messages, title }) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-end px-5 pb-6">
        <p className="text-ink-soft">No messages with {title} yet. Say hello to start the conversation.</p>
      </div>
    );
  }

  // mt-auto keeps a short conversation at the bottom, next to the composer.
  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-5 py-4">
      <ul className="mt-auto space-y-4">
        {messages.map((message) => (
          <li key={message._id} className="flex items-start gap-3">
            <Avatar name={message.sender} size={38} />
            <div className="min-w-0">
              <p>
                <span className="font-semibold">{message.sender}</span>{" "}
                <time className="ml-1 text-sm text-ink-soft">{message.time}</time>
              </p>
              <p className="max-w-[75ch] wrap-anywhere whitespace-pre-wrap">{message.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
