import Avatar from "./Avatar";
import { useAuthStore } from "../store/authStore";

// Second column: workspace name, channels, direct messages and the logged-in user.
export default function Sidebar({ workspace, channels, directMessages, activeId, onSelect }) {
  return (
    <div className="flex w-64 shrink-0 flex-col bg-side">
      <h1 className="truncate px-5 py-4 text-xl font-semibold">{workspace.name}</h1>

      <nav aria-label="Channels and direct messages" className="flex-1 overflow-y-auto px-2 pb-4">
        <Section title="Channels">
          {channels.map((channel) => (
            <Row
              key={channel._id}
              icon={channel.type === "private" ? <LockIcon /> : "#"}
              label={channel.name}
              unread={channel.unreadCount}
              active={channel._id === activeId}
              onClick={() => onSelect(channel._id)}
            />
          ))}
        </Section>

        <Section title="Direct messages">
          {directMessages.map((dm) => (
            <Row
              key={dm._id}
              icon={<OnlineDot online={dm.online} />}
              label={dm.name}
              unread={dm.unreadCount}
              active={dm._id === activeId}
              onClick={() => onSelect(dm._id)}
            />
          ))}
        </Section>
      </nav>

      <UserBar />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-3">
      <h2 className="px-3 pb-1 text-sm font-medium text-ink-soft">{title}</h2>
      <ul>{children}</ul>
    </section>
  );
}

function Row({ icon, label, unread, active, onClick }) {
  let style = "text-ink-soft hover:bg-raised hover:text-ink";
  if (active) style = "bg-selected text-on-selected";
  else if (unread > 0) style = "font-semibold text-ink hover:bg-raised";

  return (
    <li>
      <button
        type="button"
        aria-current={active ? "true" : undefined}
        onClick={onClick}
        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left ${style}`}
      >
        <span className="flex w-4 shrink-0 justify-center">{icon}</span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {unread > 0 ? (
          <span className="min-w-6 rounded-full bg-unread px-1.5 text-center text-sm font-semibold text-on-unread">
            {unread > 99 ? "99+" : unread}
            <span className="sr-only"> unread</span>
          </span>
        ) : null}
      </button>
    </li>
  );
}

function OnlineDot({ online }) {
  return (
    <>
      <span className={`size-2.5 rounded-full ${online ? "bg-online" : "border-2 border-ink-soft/60"}`} />
      <span className="sr-only">{online ? "Online" : "Offline"}</span>
    </>
  );
}

function LockIcon() {
  return (
    <>
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="2.5" y="7" width="11" height="7.5" rx="2" />
        <path d="M5 7V5a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="sr-only">Private</span>
    </>
  );
}

function UserBar() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <div className="flex items-center gap-3 bg-rail px-4 py-3">
      <Avatar name={user?.name} url={user?.avatar} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{user?.name}</p>
        <p className="truncate text-sm text-ink-soft">{user?.email}</p>
      </div>
      <button
        type="button"
        title="Log out"
        aria-label="Log out"
        onClick={logout}
        className="-mr-2 shrink-0 rounded-lg p-2 text-ink-soft hover:bg-raised hover:text-ink"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 2.5H4a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 4 15.5h3M11.5 12.5 15 9l-3.5-3.5M15 9H7" />
        </svg>
      </button>
    </div>
  );
}
