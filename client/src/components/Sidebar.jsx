import { NavLink } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import Avatar from "./Avatar";
import { IconButton } from "./Button";
import { ChannelIcon, GearIcon, InviteIcon, LogoutIcon, PlusIcon, SearchIcon } from "./icons";
import OnlineDot from "./OnlineDot";
import UnreadBadge from "./UnreadBadge";

// Second column: workspace name, channels, direct messages and the logged-in user.
export default function Sidebar({
  workspace,
  channelId,
  onNavigate,
  onInvite,
  onBrowse,
  onCreateChannel,
  onNewDm,
  onIntegrations,
}) {
  const channels = useWorkspaceStore((state) => state.channels);
  const dms = useWorkspaceStore((state) => state.dms);
  const onlineIds = useWorkspaceStore((state) => state.onlineIds);
  // Right after switching workspace, the store still holds the previous one for a moment.
  const loading = useWorkspaceStore((state) => state.workspaceId !== workspace._id || state.status === "loading");
  const myId = useAuthStore((state) => state.user?._id);
  const isAdmin = useWorkspaceStore((state) => state.members.some((m) => m._id === myId && m.role === "admin"));
  // Joined channels, plus the one we are only looking at.
  const visible = channels.filter((channel) => channel.isMember || channel._id === channelId);

  return (
    <div data-sidebar className="flex w-64 shrink-0 flex-col bg-side">
      <div className="flex items-center gap-1 py-3 pr-2 pl-5">
        <h1 title={workspace.name} className="min-w-0 flex-1 truncate text-xl font-semibold">
          {workspace.name}
        </h1>
        {isAdmin ? (
          <IconButton label="Integrations" onClick={onIntegrations}>
            <GearIcon />
          </IconButton>
        ) : null}
        <IconButton label="Invite people" onClick={onInvite}>
          <InviteIcon />
        </IconButton>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4">
        <nav aria-label="Channels">
          <div className="flex items-center pl-3">
            <h2 className="flex-1 text-sm font-medium text-ink-soft">Channels</h2>
            <IconButton label="Browse channels" onClick={onBrowse}>
              <SearchIcon size={16} />
            </IconButton>
            <IconButton label="Create a channel" onClick={onCreateChannel}>
              <PlusIcon size={16} />
            </IconButton>
          </div>
          {loading ? <RowsSkeleton count={4} /> : null}
          <ul>
            {visible.map((channel) => (
              <Row
                key={channel._id}
                to={`/w/${workspace._id}/${channel._id}`}
                unread={channel.unreadCount}
                preview={!channel.isMember}
                onClick={onNavigate}
                icon={<ChannelIcon type={channel.type} />}
              >
                {channel.name}
              </Row>
            ))}
          </ul>
        </nav>

        <nav aria-label="Direct messages" className="mt-4">
          <div className="flex items-center pl-3">
            <h2 className="flex-1 text-sm font-medium text-ink-soft">Direct messages</h2>
            <IconButton label="New message" onClick={onNewDm}>
              <PlusIcon size={16} />
            </IconButton>
          </div>
          {loading ? <RowsSkeleton count={2} /> : null}
          <ul>
            {dms.map((dm) => (
              <Row
                key={dm._id}
                to={`/w/${workspace._id}/${dm._id}`}
                unread={dm.unreadCount}
                onClick={onNavigate}
                icon={<OnlineDot online={onlineIds.includes(dm.otherUser._id)} />}
              >
                {dm.otherUser.name}
              </Row>
            ))}
          </ul>
          {dms.length === 0 && !loading ? (
            <button
              type="button"
              onClick={onNewDm}
              className="w-full rounded-lg px-3 py-1.5 text-left text-ink-soft hover:bg-raised hover:text-ink"
            >
              Message a teammate
            </button>
          ) : null}
        </nav>
      </div>

      <UserBar />
    </div>
  );
}

// Grey bars in place of channel names while the workspace opens.
const ROW_WIDTHS = ["w-24", "w-32", "w-20", "w-28"];

function RowsSkeleton({ count }) {
  return (
    <div aria-hidden="true" className="space-y-1">
      {ROW_WIDTHS.slice(0, count).map((width) => (
        <div key={width} className="flex animate-pulse items-center gap-2.5 px-3 py-2">
          <span className="size-4 rounded bg-raised" />
          <span className={`h-3.5 rounded-full bg-raised ${width}`} />
        </div>
      ))}
    </div>
  );
}

// One channel or DM. preview = a public channel we haven't joined.
function Row({ to, unread, preview, icon, onClick, children }) {
  return (
    <li>
      <NavLink
        to={to}
        onClick={onClick}
        className={({ isActive }) => {
          const color = unread > 0 ? "font-semibold text-ink" : "text-ink-soft hover:text-ink";
          return `flex items-center gap-2.5 rounded-lg px-3 py-1.5 ${
            isActive ? "bg-selected text-on-selected" : `hover:bg-raised ${color}`
          } ${preview ? "italic" : ""}`;
        }}
      >
        {({ isActive }) => (
          <>
            <span className="flex w-4 shrink-0 justify-center">{icon}</span>
            <span className="min-w-0 flex-1 truncate">{children}</span>
            {/* The open channel is about to be marked as read, so a number would only blink. */}
            {isActive ? null : <UnreadBadge count={unread} />}
          </>
        )}
      </NavLink>
    </li>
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
      <IconButton label="Log out" onClick={logout} className="-mr-2">
        <LogoutIcon />
      </IconButton>
    </div>
  );
}
