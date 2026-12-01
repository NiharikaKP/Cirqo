import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { channelTitle, continuesGroup, formatDay, startsNewDay } from "../lib/format";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";
import Button from "./Button";
import DeleteMessageModal from "./DeleteMessageModal";
import EmojiPopover from "./EmojiPopover";
import { ArrowDownIcon } from "./icons";
import Message from "./Message";

const NEAR_BOTTOM = 60; // px: close enough to count as "reading the newest messages"
const NEAR_TOP = 300; // px: start loading older messages before the user reaches the top

export default function MessageList({ channel, onInvite }) {
  const status = useChatStore((state) => state.status);
  const error = useChatStore((state) => state.error);
  const retry = useChatStore((state) => state.retry);

  if (status === "loading") return <Skeleton />;
  if (status === "error") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-ink-soft">{error}</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  }
  return <ScrollArea channel={channel} onInvite={onInvite} />;
}

function ScrollArea({ channel, onInvite }) {
  const messages = useChatStore((state) => state.messages);
  const hasMore = useChatStore((state) => state.hasMore);
  const olderStatus = useChatStore((state) => state.olderStatus);
  const loadOlder = useChatStore((state) => state.loadOlder);
  const toggleReaction = useChatStore((state) => state.toggleReaction);
  const myId = useAuthStore((state) => state.user?._id);

  const boxRef = useRef(null);
  const contentRef = useRef(null);
  const atBottom = useRef(true);
  const before = useRef({}); // what the list looked like the last time it changed
  const [hasNew, setHasNew] = useState(false); // new messages below, while reading older ones
  const [deleting, setDeleting] = useState(null); // the message in the delete dialog
  const [picker, setPicker] = useState(null); // { message, anchor } while the emoji picker is open

  function scrollToBottom() {
    boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }

  // Runs after the new messages are in the page, but before the user sees them.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const firstId = messages[0]?._id;
    const last = messages[messages.length - 1];

    if (before.current.firstId && firstId < before.current.firstId) {
      // Older messages were added on top. Scroll down by their height, so that
      // the message the user was reading stays where it was.
      box.scrollTop += box.scrollHeight - before.current.height;
    } else if (last?._id !== before.current.lastId) {
      if (atBottom.current || last.senderId?._id === myId) scrollToBottom();
      else setHasNew(true);
    }
    before.current = { firstId, lastId: last?._id, height: box.scrollHeight };

    // A very tall window can show the whole page at once: then there is nothing to scroll.
    if (hasMore && olderStatus === "idle" && box.scrollHeight <= box.clientHeight) loadOlder();
  }, [messages, hasMore, olderStatus, loadOlder, myId]);

  // The area gets smaller when the composer grows or the phone keyboard opens, and the content
  // gets taller with a reaction or while editing. Stay at the bottom in both cases.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (atBottom.current) scrollToBottom();
      before.current.height = boxRef.current.scrollHeight;
    });
    observer.observe(boxRef.current);
    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, []);

  function handleScroll() {
    const box = boxRef.current;
    atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM;
    if (atBottom.current) setHasNew(false);
    if (box.scrollTop < NEAR_TOP && olderStatus === "idle") loadOlder();
  }

  function pickReaction(emoji) {
    setPicker(null);
    // Reactions may have changed while the picker was open, so take the newest version.
    const message = messages.find((item) => item._id === picker.message._id);
    if (message) toggleReaction(message, emoji).catch((error) => toast.error(error.message));
  }

  return (
    <div className="relative min-h-0 flex-1">
      {/* overflow-anchor: none = we keep the scroll position ourselves, the browser must not help. */}
      <div
        ref={boxRef}
        onScroll={handleScroll}
        tabIndex={0}
        role="log"
        aria-label={`Messages in ${channelTitle(channel)}`}
        className="flex h-full flex-col overflow-y-auto px-5 pt-5 pb-1 [overflow-anchor:none]"
      >
        {/* mt-auto keeps a short conversation at the bottom, next to the composer. */}
        <div ref={contentRef} className="mt-auto">
          {hasMore ? (
            <OlderStatus status={olderStatus} onRetry={loadOlder} />
          ) : (
            <ChannelStart channel={channel} onInvite={onInvite} />
          )}
          <ul>
            {messages.map((message, index) => (
              <Fragment key={message._id}>
                {startsNewDay(message, messages[index - 1]) ? <DayDivider date={message.createdAt} /> : null}
                <Message
                  message={message}
                  compact={continuesGroup(message, messages[index - 1])}
                  canPost={channel.isMember}
                  toolsOpen={picker?.message._id === message._id}
                  onDelete={setDeleting}
                  onMoreEmojis={setPicker}
                />
              </Fragment>
            ))}
          </ul>
        </div>
      </div>

      {hasNew ? (
        <button
          type="button"
          onClick={scrollToBottom}
          className="press absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-unread px-4 py-1.5 text-sm font-semibold text-on-unread"
        >
          New messages
          <ArrowDownIcon size={14} />
        </button>
      ) : null}

      {deleting ? <DeleteMessageModal message={deleting} onClose={() => setDeleting(null)} /> : null}
      {picker ? (
        <EmojiPopover anchor={picker.anchor} onPick={pickReaction} onClose={() => setPicker(null)} />
      ) : null}
    </div>
  );
}

// The very beginning of a channel. It is all you see while the channel is empty.
const START_HINTS = {
  public: "Everyone in the workspace can find this channel.",
  private: "Only members of this channel can see it.",
  dm: "Only the two of you can see these messages.",
};

function ChannelStart({ channel, onInvite }) {
  const isDm = channel.type === "dm";
  return (
    <div className="pb-2">
      <h3 className="text-2xl font-semibold wrap-anywhere">
        This is the start of {isDm ? `your chat with ${channelTitle(channel)}` : channel.name}
      </h3>
      <p className="mt-1 text-ink-soft">{START_HINTS[channel.type]}</p>
      {channel.name === "general" ? (
        <Button variant="quiet" onClick={onInvite} className="mt-4">
          Invite people
        </Button>
      ) : null}
    </div>
  );
}

function OlderStatus({ status, onRetry }) {
  return (
    <div className="flex h-12 items-center justify-center text-sm text-ink-soft">
      {status === "error" ? (
        <button type="button" onClick={onRetry} className="text-link underline underline-offset-4">
          Older messages didn't load. Try again
        </button>
      ) : (
        "Loading older messages…"
      )}
    </div>
  );
}

function DayDivider({ date }) {
  return (
    <li className="mt-5 flex items-center gap-4 text-sm text-ink-soft">
      <span className="h-px flex-1 bg-line" />
      {formatDay(date)}
      <span className="h-px flex-1 bg-line" />
    </li>
  );
}

// Grey shapes in place of messages while they load.
const SKELETON_WIDTHS = ["w-2/3", "w-1/3", "w-1/2", "w-3/5"];

function Skeleton() {
  return (
    <div role="status" className="flex flex-1 flex-col justify-end gap-5 overflow-hidden px-5 pb-4">
      <span className="sr-only">Loading messages…</span>
      {SKELETON_WIDTHS.map((width) => (
        <div key={width} className="flex animate-pulse items-start gap-3">
          <div className="size-9.5 shrink-0 rounded-full bg-raised" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 rounded-full bg-raised" />
            <div className={`h-4 max-w-[75ch] rounded-full bg-raised ${width}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
