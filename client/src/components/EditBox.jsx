import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAutoHeight } from "../hooks/useAutoHeight";
import { useChatStore } from "../store/chatStore";
import Button from "./Button";

// Replaces the text of a message while I edit it. Enter saves, Esc cancels.
export default function EditBox({ message }) {
  const editMessage = useChatStore((state) => state.editMessage);
  const setEditing = useChatStore((state) => state.setEditing);
  const [text, setText] = useState(message.text);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(""); // the toxicity filter's reason, shown under the box
  const inputRef = useRef(null);
  useAutoHeight(inputRef, text);

  const isEmpty = text.trim() === "" && message.attachments.length === 0;

  useEffect(() => {
    const input = inputRef.current;
    input.focus({ preventScroll: true });
    input.setSelectionRange(input.value.length, input.value.length);
    input.form.scrollIntoView({ block: "nearest" });
  }, []);

  function close() {
    setEditing(null);
    // Otherwise the focus is lost together with the text box.
    // A reply goes back to the thread's composer, everything else to the channel's.
    const composerId = message.parentId ? "thread-composer" : "composer";
    if (window.matchMedia("(hover: hover)").matches) document.getElementById(composerId)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isEmpty || busy) return;
    if (text.trim() === message.text) return close();

    setBusy(true);
    try {
      await editMessage(message._id, text);
      close();
    } catch (error) {
      if (error.moderation) setBlocked(error.message);
      else toast.error(error.message);
      setBusy(false);
    }
  }

  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") close();
    if (event.key === "Enter" && !event.shiftKey) handleSubmit(event);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-1 max-w-[75ch] rounded-2xl border border-line bg-field p-2 focus-within:border-link"
    >
      <textarea
        ref={inputRef}
        aria-label="Edit message"
        rows={1}
        maxLength={4000}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setBlocked("");
        }}
        onKeyDown={handleKeyDown}
        className="block w-full resize-none bg-transparent px-2 py-1 outline-none"
      />
      {blocked ? (
        <p role="alert" className="px-2 pt-1 text-sm text-danger">
          {blocked}
        </p>
      ) : null}
      <div className="mt-1 flex justify-end gap-2">
        <Button variant="quiet" onClick={close} className="px-4 py-1 text-sm">
          Cancel
        </Button>
        <Button type="submit" disabled={isEmpty || busy} className="px-4 py-1 text-sm">
          {busy ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
