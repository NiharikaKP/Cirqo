import { useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { drafts } from "../lib/drafts";
import { emit } from "../lib/socket";
import { useChatStore } from "../store/chatStore";
import Button from "./Button";

const MAX_TEXT = 4000;
const MAX_HEIGHT = 200; // px, then the text box scrolls
const TYPING_REPEAT = 2500; // send typing:start at most this often
const TYPING_IDLE = 3000; // no key pressed for this long = stopped typing

export default function Composer({ channel }) {
  const sendMessage = useChatStore((state) => state.sendMessage);
  const connected = useChatStore((state) => state.connected);
  const [text, setText] = useState(() => drafts.get(channel._id) || "");
  const inputRef = useRef(null);
  const typing = useTypingEvents(channel._id);

  const canSend = connected && text.trim() !== "";
  const left = MAX_TEXT - text.length;

  function updateText(value) {
    drafts.set(channel._id, value);
    setText(value);
  }

  // The box grows with its text, up to MAX_HEIGHT.
  useLayoutEffect(() => {
    const input = inputRef.current;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, MAX_HEIGHT)}px`;
  }, [text]);

  function handleChange(event) {
    updateText(event.target.value);
    if (event.target.value.trim()) typing.start();
    else typing.stop();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSend) return;

    const sent = text;
    updateText("");
    typing.stop();
    inputRef.current.focus();
    try {
      await sendMessage(channel._id, sent);
    } catch (error) {
      toast.error(error.message);
      // Give the text back, in front of anything typed in the meantime.
      const typed = drafts.get(channel._id);
      updateText(typed ? `${sent}\n${typed}` : sent);
    }
  }

  // Enter sends, Shift+Enter makes a new line. isComposing: Enter only confirms a word
  // in Hindi, Japanese and other input methods.
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) handleSubmit(event);
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 pb-5">
      <div className="flex items-end gap-2 rounded-3xl border border-line bg-field py-1.5 pr-1.5 pl-5 focus-within:border-link">
        <label htmlFor="composer" className="sr-only">
          Message {channel.name}
        </label>
        <textarea
          id="composer"
          ref={inputRef}
          rows={1}
          autoFocus={window.matchMedia("(hover: hover)").matches} // on phones this would open the keyboard
          maxLength={MAX_TEXT}
          placeholder={`Message ${channel.name}`}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1 resize-none bg-transparent py-2 outline-none"
        />
        {left <= 400 ? <span className="py-2 text-sm text-ink-soft">{left}</span> : null}
        <Button type="submit" disabled={!canSend}>
          Send
        </Button>
      </div>
    </form>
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
