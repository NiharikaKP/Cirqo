import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { channelTitle } from "../lib/format";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import { AtIcon } from "./icons";

// Socket event mention:new → a toast, unless the message is already on my screen.
export function showMentionToast(mention) {
  const chat = useChatStore.getState();
  const onScreen = document.visibilityState === "visible" && Boolean(chat.findMessage(mention.messageId));
  if (onScreen) return;

  const { channels, dms, workspaceId } = useWorkspaceStore.getState();
  // A channel of another workspace isn't in my lists: then the toast has no link.
  const channel = [...channels, ...dms].find((item) => item._id === mention.channelId);

  // id: an edit that mentions me again replaces the toast instead of adding a second one.
  toast((t) => <MentionToast toastId={t.id} mention={mention} channel={channel} workspaceId={workspaceId} />, {
    id: `mention-${mention.messageId}`,
    duration: 6000,
  });
}

function MentionToast({ toastId, mention, channel, workspaceId }) {
  const navigate = useNavigate();
  const where = channel ? (channel.type === "dm" ? "a direct message" : `#${channelTitle(channel)}`) : "a channel";

  function open() {
    toast.dismiss(toastId);
    if (!channel) return;
    const params = new URLSearchParams({ msg: mention.messageId });
    if (mention.parentId) params.set("thread", mention.parentId);
    navigate(`/w/${workspaceId}/${channel._id}?${params}`);
  }

  return (
    <button type="button" onClick={open} className="flex max-w-sm items-start gap-3 text-left">
      <span className="mt-0.5 rounded-full bg-unread p-1.5 text-on-unread">
        <AtIcon size={16} />
      </span>
      <span className="min-w-0">
        <span className="block">
          <strong>{mention.from.name}</strong> mentioned you in {where}
        </span>
        {mention.text ? <span className="line-clamp-2 text-sm wrap-anywhere text-ink-soft">{mention.text}</span> : null}
      </span>
    </button>
  );
}
