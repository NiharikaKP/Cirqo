import { channelTitle } from "../lib/format";
import { useWorkspaceStore } from "../store/workspaceStore";
import Avatar from "./Avatar";
import Button, { IconButton } from "./Button";
import { ChannelIcon, InviteIcon, MenuIcon, SearchIcon, SparkleIcon } from "./icons";
import OnlineDot from "./OnlineDot";

// "⌘K" on a Mac, "Ctrl K" everywhere else.
const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

// Top bar of the chat. The menu button only shows on small screens.
// channel is missing while the workspace is still loading.
export default function ChatHeader({ channel, onOpenMenu, onLeave, onAddPeople, onCatchUp, onSearch }) {
  const canLeave = channel?.isMember && channel.type !== "dm" && channel.name !== "general";
  const canAddPeople = channel?.isMember && channel.type === "private";

  return (
    <header className="flex min-h-16 items-center gap-3 border-b border-line px-5 py-2">
      <IconButton label="Open menu" onClick={onOpenMenu} className="-ml-2 md:hidden">
        <MenuIcon size={20} />
      </IconButton>
      {channel ? <Title channel={channel} /> : null}
      {channel ? (
        <>
          {/* Ice blue = AI. Filled, because ice blue text would be too pale on the light theme. */}
          <button
            type="button"
            onClick={onCatchUp}
            title="Catch me up"
            className="press flex shrink-0 items-center gap-2 rounded-full bg-ai px-3 py-2 font-semibold text-on-ai sm:px-4"
          >
            <SparkleIcon />
            <span className="sr-only sm:not-sr-only">Catch me up</span>
          </button>
          <button
            type="button"
            onClick={onSearch}
            title={`Search messages (${SHORTCUT})`}
            aria-label="Search messages"
            className="flex shrink-0 items-center gap-2 rounded-full p-2 text-ink-soft hover:bg-raised hover:text-ink md:border md:border-line md:py-1.5 md:pr-2 md:pl-3"
          >
            <SearchIcon />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden rounded-md bg-raised px-1.5 font-sans text-xs md:inline">{SHORTCUT}</kbd>
          </button>
        </>
      ) : null}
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
