import { channelTitle } from "../lib/format";
import { useWorkspaceStore } from "../store/workspaceStore";
import Avatar from "./Avatar";
import Button, { IconButton } from "./Button";
import { ChannelIcon, InviteIcon, MenuIcon } from "./icons";
import OnlineDot from "./OnlineDot";

// Top bar of the chat. The menu button only shows on small screens.
// channel is missing while the workspace is still loading.
export default function ChatHeader({ channel, onOpenMenu, onLeave, onAddPeople }) {
  const canLeave = channel?.isMember && channel.type !== "dm" && channel.name !== "general";
  const canAddPeople = channel?.isMember && channel.type === "private";

  return (
    <header className="flex min-h-16 items-center gap-3 border-b border-line px-5 py-2">
      <IconButton label="Open menu" onClick={onOpenMenu} className="-ml-2 md:hidden">
        <MenuIcon size={20} />
      </IconButton>
      {channel ? <Title channel={channel} /> : null}
      {canAddPeople ? (
        <IconButton label="Add people" onClick={onAddPeople}>
          <InviteIcon />
        </IconButton>
      ) : null}
      {canLeave ? (
        <Button variant="quiet" onClick={onLeave} aria-label={`Leave ${channel.name}`}>
          Leave
        </Button>
      ) : null}
    </header>
  );
}

function Title({ channel }) {
  const isDm = channel.type === "dm";
  const online = useWorkspaceStore((state) => isDm && state.onlineIds.includes(channel.otherUser._id));

  return (
    <h2 className="flex min-w-0 flex-1 items-center gap-2 text-xl font-semibold">
      {isDm ? (
        <Avatar name={channel.otherUser.name} url={channel.otherUser.avatar} size={30} />
      ) : (
        <ChannelIcon type={channel.type} size={17} />
      )}
      <span className="truncate">{channelTitle(channel)}</span>
      {isDm ? <OnlineDot online={online} /> : null}
    </h2>
  );
}
