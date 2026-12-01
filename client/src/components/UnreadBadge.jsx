// Amber number behind a channel or DM with unread messages.
export default function UnreadBadge({ count }) {
  if (count === 0) return null;
  return (
    <span className="shrink-0 rounded-full bg-unread px-2 text-sm leading-5 font-semibold text-on-unread">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> unread</span>
    </span>
  );
}
