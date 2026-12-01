import { NavLink } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import Avatar from "./Avatar";
import { IconButton } from "./Button";
import { ChannelIcon, InviteIcon, LogoutIcon, PlusIcon, SearchIcon } from "./icons";
import OnlineDot from "./OnlineDot";

// Second column: workspace name, channels, members and the logged-in user.
export default function Sidebar({ workspace, channelId, onNavigate, onInvite, onBrowse, onCreateChannel }) {
  const channels = useWorkspaceStore((state) => state.channels);
  // Joined channels, plus the one we are only looking at.
  const visible = channels.filter((channel) => channel.isMember || channel._id === channelId);

  return (
    <div className="flex w-64 shrink-0 flex-col bg-side">
      <div className="flex items-center gap-1 py-3 pr-2 pl-5">
        <h1 title={workspace.name} className="min-w-0 flex-1 truncate text-xl font-semibold">
          {workspace.name}
        </h1>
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
          <ul>
            {visible.map((channel) => (
              <ChannelRow key={channel._id} channel={channel} onClick={onNavigate} />
            ))}
          </ul>
        </nav>

        <MemberList />
      </div>

      <UserBar />
    </div>
  );
}

function ChannelRow({ channel, onClick }) {
  return (
    <li>
      <NavLink
        to={`/w/${channel.workspaceId}/${channel._id}`}
        onClick={onClick}
        className={({ isActive }) =>
          `flex items-center gap-2.5 rounded-lg px-3 py-1.5 ${
            isActive ? "bg-selected text-on-selected" : "text-ink-soft hover:bg-raised hover:text-ink"
          } ${channel.isMember ? "" : "italic"}`
        }
      >
        <span className="flex w-4 shrink-0 justify-center">
          <ChannelIcon type={channel.type} />
        </span>
        <span className="min-w-0 flex-1 truncate">{channel.name}</span>
      </NavLink>
    </li>
  );
}

function MemberList() {
  const members = useWorkspaceStore((state) => state.members);
  const onlineIds = useWorkspaceStore((state) => state.onlineIds);
  const myId = useAuthStore((state) => state.user?._id);

  // Online people first, then by name.
  const online = new Set(onlineIds);
  const sorted = [...members].sort(
    (a, b) => online.has(b._id) - online.has(a._id) || a.name.localeCompare(b.name)
  );

  return (
    <section className="mt-4">
      <h2 className="px-3 pb-1 text-sm font-medium text-ink-soft">Members ({members.length})</h2>
      <ul>
        {sorted.map((member) => (
          <li
            key={member._id}
            title={member.email}
            className={`flex items-center gap-2.5 px-3 py-1.5 ${online.has(member._id) ? "" : "text-ink-soft"}`}
          >
            <span className="flex w-4 shrink-0 justify-center">
              <OnlineDot online={online.has(member._id)} />
            </span>
            <span className="min-w-0 truncate">{member.name}</span>
            {member._id === myId ? <span className="text-sm text-ink-soft">you</span> : null}
          </li>
        ))}
      </ul>
    </section>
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
