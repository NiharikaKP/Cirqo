import { useState } from "react";
import toast from "react-hot-toast";
import DeleteMessageModal from "../components/DeleteMessageModal";
import EmojiPopover from "../components/EmojiPopover";
import { useChatStore } from "../store/chatStore";

// The two pop-ups a list of messages needs: "Delete this message?" and the full emoji picker.
// Used by the channel and by the thread panel. Put {dialogs} somewhere in the returned JSX.
export function useMessageDialogs() {
  const toggleReaction = useChatStore((state) => state.toggleReaction);
  const findMessage = useChatStore((state) => state.findMessage);
  const [deleting, setDeleting] = useState(null); // the message in the delete dialog
  const [picker, setPicker] = useState(null); // { message, anchor } while the emoji picker is open

  function pickReaction(emoji) {
    setPicker(null);
    // Reactions may have changed while the picker was open, so take the newest version.
    const message = findMessage(picker.message._id);
    if (message) toggleReaction(message, emoji).catch((error) => toast.error(error.message));
  }

  const dialogs = (
    <>
      {deleting ? <DeleteMessageModal message={deleting} onClose={() => setDeleting(null)} /> : null}
      {picker ? <EmojiPopover anchor={picker.anchor} onPick={pickReaction} onClose={() => setPicker(null)} /> : null}
    </>
  );

  return { onDelete: setDeleting, onMoreEmojis: setPicker, pickerMessageId: picker?.message._id, dialogs };
}
