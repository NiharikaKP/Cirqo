import { IconButton } from "./Button";
import { preloadEmojiPicker } from "./EmojiPopover";
import { EditIcon, SmileIcon, ThreadIcon, TrashIcon } from "./icons";

const QUICK_EMOJIS = ["👍", "❤️", "😂"];

// The small toolbar of a message. index.css decides when it is visible (.message-tools).
// onReply is missing inside a thread: replies can't have replies.
export default function MessageTools({ open, canEdit, canDelete, onReply, onReact, onMoreEmojis, onEdit, onDelete }) {
  return (
    <div
      role="group"
      aria-label="Message actions"
      data-open={open ? "" : undefined}
      onMouseEnter={preloadEmojiPicker}
      className="message-tools absolute -top-6 right-1 z-1 flex rounded-xl border border-line bg-panel p-0.5"
    >
      {QUICK_EMOJIS.map((emoji) => (
        <IconButton key={emoji} label={`React with ${emoji}`} onClick={() => onReact(emoji)} className="press">
          <span className="block size-4.5 text-center leading-4.5">{emoji}</span>
        </IconButton>
      ))}
      <IconButton
        label="More reactions"
        onClick={(event) => onMoreEmojis(event.currentTarget.getBoundingClientRect())}
        className="press"
      >
        <SmileIcon />
      </IconButton>
      {onReply ? (
        <IconButton label="Reply in thread" onClick={onReply} className="press">
          <ThreadIcon />
        </IconButton>
      ) : null}
      {canEdit ? (
        <IconButton label="Edit message" onClick={onEdit} className="press">
          <EditIcon />
        </IconButton>
      ) : null}
      {canDelete ? (
        <IconButton label="Delete message" onClick={onDelete} className="press hover:text-danger">
          <TrashIcon />
        </IconButton>
      ) : null}
    </div>
  );
}
