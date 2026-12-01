import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import toast from "react-hot-toast";
import { useAutoHeight } from "../hooks/useAutoHeight";
import { useFileDrop } from "../hooks/useFileDrop";
import { useUploads } from "../hooks/useUploads";
import { drafts } from "../lib/drafts";
import { channelTitle } from "../lib/format";
import { emit } from "../lib/socket";
import { useChatStore } from "../store/chatStore";
import Button, { IconButton } from "./Button";
import ComposerFiles from "./ComposerFiles";
import EmojiPopover, { preloadEmojiPicker } from "./EmojiPopover";
import { AttachIcon, SmileIcon } from "./icons";

const MAX_TEXT = 4000;
const TYPING_REPEAT = 2500; // send typing:start at most this often
const TYPING_IDLE = 3000; // no key pressed for this long = stopped typing

export default function Composer({ channel }) {
  const sendMessage = useChatStore((state) => state.sendMessage);
  const editLast = useChatStore((state) => state.editLast);
  const connected = useChatStore((state) => state.connected);
  const [text, setText] = useState(() => drafts.get(channel._id) || "");
  const [pickerAnchor, setPickerAnchor] = useState(null); // set while the emoji picker is open
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const uploads = useUploads(channel._id);
  const dragging = useFileDrop(uploads.add);
  const typing = useTypingEvents(channel._id);

  const hasContent = text.trim() !== "" || uploads.files.length > 0;
  const canSend = connected && hasContent && !uploads.uploading;
  const left = MAX_TEXT - text.length;

  function updateText(value) {
    drafts.set(channel._id, value);
    setText(value);
  }

  useAutoHeight(inputRef, text);

  function handleChange(event) {
    updateText(event.target.value);
    if (event.target.value.trim()) typing.start();
    else typing.stop();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSend) return;

    const sent = text;
    const attachments = uploads.take();
    updateText("");
    typing.stop();
    inputRef.current.focus();
    try {
      await sendMessage(channel._id, sent, attachments);
    } catch (error) {
      toast.error(error.message);
      // Give everything back, in front of anything added in the meantime.
      uploads.putBack(attachments);
      const typed = drafts.get(channel._id);
      updateText(typed ? `${sent}\n${typed}` : sent);
    }
  }

  // Enter sends, Shift+Enter makes a new line. isComposing: Enter only confirms a word
  // in Hindi, Japanese and other input methods.
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) handleSubmit(event);
    if (event.key === "ArrowUp" && text === "") {
      event.preventDefault(); // otherwise the cursor jumps in the edit box that opens
      editLast();
    }
  }

  function handleFileInput(event) {
    uploads.add([...event.target.files]);
    event.target.value = ""; // so that choosing the same file again works
    inputRef.current.focus();
  }

  // Ctrl+V with a screenshot. Pasting text works as usual.
  function handlePaste(event) {
    const files = [...event.clipboardData.files];
    if (files.length === 0) return;
    event.preventDefault();
    uploads.add(files);
  }

  function insertEmoji(emoji) {
    const input = inputRef.current;
    const { selectionStart, selectionEnd } = input;
    const value = text.slice(0, selectionStart) + emoji + text.slice(selectionEnd);

    // flushSync = update the page now. The picker must be gone before the text box can get the focus,
    // and the new text must be in it before we can place the cursor behind the emoji.
    flushSync(() => {
      setPickerAnchor(null);
      if (value.length <= MAX_TEXT) updateText(value);
    });
    input.focus();
    const cursor = selectionStart + emoji.length;
    input.setSelectionRange(cursor, cursor);
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="px-5 pb-5">
        <div className="rounded-3xl border border-line bg-field p-1.5 focus-within:border-link">
          <ComposerFiles files={uploads.files} onRemove={uploads.remove} />
          <div className="flex items-end gap-1">
            <label htmlFor="composer" className="sr-only">
              Message {channelTitle(channel)}
            </label>
            <input ref={fileInputRef} type="file" multiple hidden onChange={handleFileInput} />
            <IconButton label="Attach files" onClick={() => fileInputRef.current.click()} className="rounded-full p-2.5">
              <AttachIcon />
            </IconButton>
            <textarea
              id="composer"
              ref={inputRef}
              rows={1}
              autoFocus={window.matchMedia("(hover: hover)").matches} // on phones this would open the keyboard
              maxLength={MAX_TEXT}
              placeholder={`Message ${channelTitle(channel)}`}
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              className="min-w-0 flex-1 resize-none bg-transparent py-2 outline-none placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap"
            />
            {left <= 400 ? <span className="py-2 text-sm text-ink-soft">{left}</span> : null}
            <IconButton
              label="Add an emoji"
              onMouseEnter={preloadEmojiPicker}
              onClick={(event) => setPickerAnchor(event.currentTarget.getBoundingClientRect())}
              className="rounded-full p-2.5"
            >
              <SmileIcon />
            </IconButton>
            <Button type="submit" disabled={!canSend}>
              Send
            </Button>
          </div>
        </div>
      </form>

      {/* Outside of the form: Enter in the emoji search must not send the message. */}
      {pickerAnchor ? (
        <EmojiPopover anchor={pickerAnchor} onPick={insertEmoji} onClose={() => setPickerAnchor(null)} />
      ) : null}
      {dragging ? (
        // pointer-events-none: the overlay must not get drag events of its own, or it would flicker.
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-panel/90 p-5">
          <p className="rounded-3xl border-2 border-dashed border-link px-10 py-8 text-center text-xl font-semibold wrap-anywhere">
            Drop files to add them to your message
          </p>
        </div>
      ) : null}
    </>
  );
}

// Tells the others that we are typing, without sending an event for every key.
function useTypingEvents(channelId) {
  const lastSent = useRef(0); // when we last sent typing:start. 0 = not typing
  const idleTimer = useRef(null);

  function stop() {
    clearTimeout(idleTimer.current);
    if (lastSent.current === 0) return;
    lastSent.current = 0;
    emit("typing:stop", { channelId }).catch(() => {});
  }

  function start() {
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(stop, TYPING_IDLE);
    if (Date.now() - lastSent.current < TYPING_REPEAT) return;
    lastSent.current = Date.now();
    emit("typing:start", { channelId }).catch(() => {});
  }

  // Leaving the channel in the middle of a sentence also counts as stopping.
  useEffect(() => stop, [channelId]);

  return { start, stop };
}
