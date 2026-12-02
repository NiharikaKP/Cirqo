import { memo } from "react";
import toast from "react-hot-toast";
import { formatTime } from "../lib/format";
import { splitMentions } from "../lib/mentions";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import Attachments from "./Attachments";
import Avatar from "./Avatar";
import EditBox from "./EditBox";
import MessageTools from "./MessageTools";
import Reactions from "./Reactions";

// memo: when a new message arrives, the messages that didn't change are not rendered again.
// compact = same sender as the message above, so name and avatar are left out.
// canPost = I'm a member of the channel. toolsOpen = keep the toolbar visible (picker is open).
// onOpenThread is only given in the channel list: there a message can get replies.
const Message = memo(function Message({ message, compact, canPost, toolsOpen, onDelete, onMoreEmojis, onOpenThread }) {
  const myId = useAuthStore((state) => state.user?._id);
  const isMine = myId === message.senderId?._id;
  const mentionsMe = !message.deletedAt && message.mentions?.includes(myId);
  const isEditing = useChatStore((state) => state.editingId === message._id);
  const setEditing = useChatStore((state) => state.setEditing);
  const toggleReaction = useChatStore((state) => state.toggleReaction);

  // A deleted account has no sender any more.
  const name = message.senderId?.name || "Deleted user";
  const hasTools = canPost && !message.deletedAt && !isEditing;

  function react(emoji) {
    toggleReaction(message, emoji).catch((error) => toast.error(error.message));
  }

  return (
    // tabIndex: the keyboard (Tab) or a tap on a phone selects the message and shows its toolbar.
    <li
      tabIndex={hasTools ? 0 : undefined}
      data-message-id={message._id}
      className={`message group relative rounded-lg pl-12.5 ${compact ? "mt-0.5" : "mt-4"} ${
        mentionsMe ? "mentions-me" : ""
      }`}
    >
      {compact ? (
        <time
          dateTime={message.createdAt}
          className="absolute top-1 left-0 w-10.5 text-center text-[0.6875rem] text-ink-soft opacity-0 group-hover:opacity-100"
        >
          {formatTime(message.createdAt).replace(/ .*/, "")}
        </time>
      ) : (
        <>
          <span className="absolute top-0.5 left-0">
            <Avatar name={name} url={message.senderId?.avatar} size={38} />
          </span>
          <p className="flex items-baseline gap-2">
            <span className="min-w-0 truncate font-semibold">{name}</span>
            <time dateTime={message.createdAt} className="shrink-0 text-sm text-ink-soft">
              {formatTime(message.createdAt)}
            </time>
          </p>
        </>
      )}

      <Body message={message} isEditing={isEditing} />

      {message.reactions.length > 0 && !message.deletedAt ? (
        <Reactions reactions={message.reactions} disabled={!canPost} onToggle={react} />
      ) : null}

      {onOpenThread && message.replyCount > 0 ? (
        <button
          type="button"
          onClick={() => onOpenThread(message)}
          className="mt-1 flex items-center gap-1.5 rounded-lg text-sm font-semibold text-link hover:underline"
        >
          {message.replyCount === 1 ? "1 reply" : `${message.replyCount} replies`}
        </button>
      ) : null}

      {hasTools ? (
        <MessageTools
          open={toolsOpen}
          isMine={isMine}
          onReply={onOpenThread && (() => onOpenThread(message))}
          onReact={react}
          onMoreEmojis={(anchor) => onMoreEmojis({ message, anchor })}
          onEdit={() => setEditing(message._id)}
          onDelete={() => onDelete(message)}
        />
      ) : null}
    </li>
  );
});

function Body({ message, isEditing }) {
  if (message.deletedAt) return <p className="text-ink-soft italic">This message was deleted</p>;

  return (
    <>
      {isEditing ? <EditBox message={message} /> : null}
      {!isEditing && message.text ? (
        <p className="max-w-[75ch] wrap-anywhere whitespace-pre-wrap">
          <MessageText text={message.text} />
          {message.editedAt ? <span className="text-sm text-ink-soft"> (edited)</span> : null}
        </p>
      ) : null}
      {message.attachments.length > 0 ? <Attachments attachments={message.attachments} /> : null}
    </>
  );
}

// The text with every @mention highlighted: amber when it's me, blue for others.
function MessageText({ text }) {
  const members = useWorkspaceStore((state) => state.members);
  const myId = useAuthStore((state) => state.user?._id);

  return splitMentions(text, members).map((part, index) =>
    typeof part === "string" ? (
      part
    ) : (
      <span
        key={index}
        className={`rounded px-0.5 font-semibold ${
          part.ids.includes(myId) ? "bg-unread text-on-unread" : "bg-link/15 text-link"
        }`}
      >
        {part.text}
      </span>
    )
  );
}

export default Message;
