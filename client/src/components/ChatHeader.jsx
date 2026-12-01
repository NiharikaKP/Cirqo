import Button, { IconButton } from "./Button";
import { ChannelIcon, MenuIcon } from "./icons";

// Top bar of the chat. The menu button only shows on small screens.
// channel is missing while the workspace is still loading.
export default function ChatHeader({ channel, onOpenMenu, onLeave }) {
  const canLeave = channel?.isMember && channel.name !== "general";

  return (
    <header className="flex min-h-16 items-center gap-3 border-b border-line px-5 py-2">
      <IconButton label="Open menu" onClick={onOpenMenu} className="-ml-2 md:hidden">
        <MenuIcon size={20} />
      </IconButton>
      {channel ? (
        <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-xl font-semibold">
          <ChannelIcon type={channel.type} size={17} />
          <span className="truncate">{channel.name}</span>
        </h2>
      ) : null}
      {canLeave ? (
        <Button variant="quiet" onClick={onLeave} aria-label={`Leave ${channel.name}`}>
          Leave
        </Button>
      ) : null}
    </header>
  );
}
