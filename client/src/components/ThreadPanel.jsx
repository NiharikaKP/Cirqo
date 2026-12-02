import { useEffect, useLayoutEffect, useRef } from "react";
import { useMessageDialogs } from "../hooks/useMessageDialogs";
import { flash } from "../lib/flash";
import { channelTitle, continuesGroup } from "../lib/format";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";
import Button, { IconButton } from "./Button";
import Composer from "./Composer";
import { CloseIcon } from "./icons";
import Message from "./Message";

const NEAR_BOTTOM = 60; // px

// The replies of one message, next to the chat (over it on small screens).
// It is mounted again for every thread (key), like ChatPane for every channel.
export default function ThreadPanel({ channel, parentId, jumpTo, onJumped, onClose }) {
  const thread = useChatStore((state) => state.thread);
  // The thread can only be loaded once the channel is open, because opening a channel resets it.
  const channelReady = useChatStore((state) => state.channelId === channel._id);
  const openThread = useChatStore((state) => state.openThread);
  const closeThread = useChatStore((state) => state.closeThread);

  useEffect(() => {
    if (!channelReady) return;
    openThread(parentId);
    return () => closeThread(parentId);
  }, [channelReady, parentId, openThread, closeThread]);

  // Esc closes the thread, but not while typing (Esc cancels an edit there) or in a dialog.
  useEffect(() => {
    function handleKey(event) {
      const typing = event.target.closest?.("textarea, input");
      if (event.key === "Escape" && !typing && !document.querySelector("dialog[open]")) onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const current = thread?.parentId === parentId ? thread : null;

  return (
    <aside
      aria-label="Thread"
      className="absolute inset-0 z-10 flex flex-col bg-panel lg:static lg:z-auto lg:w-[26rem] lg:shrink-0 lg:border-l lg:border-line"
    >
      <header className="flex min-h-16 items-center gap-3 border-b border-line py-2 pr-3 pl-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">Thread</h2>
          <p className="truncate text-sm text-ink-soft">
            {channel.type === "dm" ? channelTitle(channel) : `# ${channel.name}`}
          </p>
        </div>
        <IconButton label="Close thread" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </header>

      {!current || current.status === "loading" ? <ThreadSkeleton /> : null}
      {current?.status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
          <p className="text-ink-soft">{current.error}</p>
          <Button onClick={() => openThread(parentId)}>Try again</Button>
        </div>
      ) : null}
      {current?.status === "ready" ? (
        <Replies channel={channel} thread={current} jumpTo={jumpTo} onJumped={onJumped} />
      ) : null}
    </aside>
  );
}

function Replies({ channel, thread, jumpTo, onJumped }) {
  const { parent, replies } = thread;
  const myId = useAuthStore((state) => state.user?._id);
  const { onDelete, onMoreEmojis, pickerMessageId, dialogs } = useMessageDialogs();
  const boxRef = useRef(null);
  const atBottom = useRef(true);
  const lastId = useRef(null);

  // Like the channel: a new reply scrolls into view if we were at the bottom or wrote it ourselves.
  useLayoutEffect(() => {
    const last = replies[replies.length - 1];
    if (last && last._id !== lastId.current && (atBottom.current || last.senderId?._id === myId)) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
    lastId.current = last?._id;
  }, [replies, myId]);

  // A reply from search or a mention: highlight it.
  useEffect(() => {
    if (!jumpTo) return;
    const element = boxRef.current.querySelector(`[data-message-id="${CSS.escape(jumpTo)}"]`);
    if (element) {
      element.scrollIntoView({ block: "center" });
      flash(element);
    }
    onJumped();
  }, [jumpTo, onJumped]);

  function handleScroll() {
    const box = boxRef.current;
    atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM;
  }

  const count = replies.length;
  const messageProps = { canPost: channel.isMember, onDelete, onMoreEmojis };

  return (
    <>
      <div ref={boxRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-3">
        <ul>
          <Message message={parent} compact={false} toolsOpen={pickerMessageId === parent._id} {...messageProps} />
        </ul>
        <div className="my-4 flex items-center gap-3 text-sm text-ink-soft">
          <span>{count === 0 ? "No replies yet" : count === 1 ? "1 reply" : `${count} replies`}</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <ul>
          {replies.map((reply, index) => (
            <Message
              key={reply._id}
              message={reply}
              compact={index > 0 && continuesGroup(reply, replies[index - 1])}
              toolsOpen={pickerMessageId === reply._id}
              {...messageProps}
            />
          ))}
        </ul>
      </div>

      <ReplyBox channel={channel} parent={parent} />
      {dialogs}
    </>
  );
}

// The composer, or why there is none.
function ReplyBox({ channel, parent }) {
  if (parent.deletedAt) {
    return <p className="mx-5 mb-5 rounded-2xl bg-raised px-4 py-3 text-ink-soft">This message was deleted, so it can't get new replies.</p>;
  }
  if (!channel.isMember) {
    return <p className="mx-5 mb-5 rounded-2xl bg-raised px-4 py-3 text-ink-soft">Join this channel to reply.</p>;
  }
  return <Composer channel={channel} parentId={parent._id} />;
}

function ThreadSkeleton() {
  return (
    <div role="status" className="flex flex-1 flex-col gap-5 px-5 pt-5">
      <span className="sr-only">Loading thread…</span>
      {["w-3/4", "w-1/2", "w-2/3"].map((width) => (
        <div key={width} className="flex animate-pulse items-start gap-3">
          <div className="size-9.5 shrink-0 rounded-full bg-raised" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-28 rounded-full bg-raised" />
            <div className={`h-4 rounded-full bg-raised ${width}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
