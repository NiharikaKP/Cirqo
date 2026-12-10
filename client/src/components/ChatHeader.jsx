import { useEffect, useId, useRef, useState } from "react";
import { channelTitle } from "../lib/format";
import { useWorkspaceStore } from "../store/workspaceStore";
import Avatar from "./Avatar";
import Button, { IconButton } from "./Button";
import { ChannelIcon, InviteIcon, MenuIcon, SearchIcon, SparkleIcon, VideoIcon } from "./icons";
import OnlineDot from "./OnlineDot";

// "⌘K" on a Mac, "Ctrl K" everywhere else.
const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

// Top bar of the chat. The menu button only shows on small screens.
// channel is missing while the workspace is still loading. onMeet is missing where no meeting can start.
export default function ChatHeader({ channel, menuOpen, onOpenMenu, onLeave, onAddPeople, onCatchUp, onSearch, onMeet }) {
  const canLeave = channel?.isMember && channel.type !== "dm" && channel.name !== "general";
  const canAddPeople = channel?.isMember && channel.type === "private";
  // On a phone the channel list is hidden, so the menu button gets an amber dot when another
  // channel or DM has unread messages. Channels I haven't joined don't count (the sidebar hides them too).
  const unreadElsewhere = useWorkspaceStore((state) =>
    [...state.channels, ...state.dms].some(
      (item) => item._id !== channel?._id && item.unreadCount > 0 && (item.type === "dm" || item.isMember)
    )
  );

  return (
    <header className="flex min-h-16 items-center gap-3 border-b border-line px-5 py-2">
      <IconButton
        label={unreadElsewhere ? "Open menu (unread messages)" : "Open menu"}
        aria-expanded={Boolean(menuOpen)}
        aria-controls="app-menu"
        onClick={onOpenMenu}
        className="relative -ml-2 md:hidden"
      >
        <MenuIcon size={20} />
        {unreadElsewhere ? (
          <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-unread ring-2 ring-panel" />
        ) : null}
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
      {onMeet ? <MeetMenu onMeet={onMeet} /> : null}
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
    <div className="min-w-0 flex-1">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        {isDm ? (
          <Avatar name={channel.otherUser.name} url={channel.otherUser.avatar} size={30} />
        ) : (
          <ChannelIcon type={channel.type} size={17} />
        )}
        <span className="truncate">{channelTitle(channel)}</span>
        {isDm && !channel.otherUser.isBot ? <OnlineDot online={online} /> : null}
      </h2>
      {/* Set with /topic. The full text shows on hover when it doesn't fit. */}
      {channel.topic ? (
        <p title={channel.topic} className="truncate text-sm text-ink-soft">
          {channel.topic}
        </p>
      ) : null}
    </div>
  );
}

// 📹 Meet: a small menu with the two providers. Esc, a click outside or a choice closes it.
function MeetMenu({ onMeet }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!boxRef.current.contains(event.target)) setOpen(false);
    };
    const closeOnEsc = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEsc);
    // The first choice gets the keyboard focus, so arrow-free Tab and Enter work right away.
    boxRef.current.querySelector("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEsc);
    };
  }, [open]);

  function choose(provider) {
    setOpen(false);
    onMeet(provider); // still inside the click, so the browser lets it open a tab or popup
  }

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title="Start a meeting"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full p-2 text-ink-soft hover:bg-raised hover:text-ink md:border md:border-line md:py-1.5 md:pr-3 md:pl-2.5"
      >
        <VideoIcon />
        <span className="hidden md:inline">Meet</span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Start a meeting with"
          className="absolute top-full right-0 z-20 mt-2 w-56 rounded-2xl border border-line bg-panel p-1.5"
        >
          {[
            ["google_meet", "Google Meet"],
            ["teams", "Microsoft Teams"],
          ].map(([provider, label]) => (
            <button
              key={provider}
              type="button"
              role="menuitem"
              onClick={() => choose(provider)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-raised focus-visible:bg-raised"
            >
              <VideoIcon size={16} />
              {label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
