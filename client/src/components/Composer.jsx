import { useEffect, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import toast from "react-hot-toast";
import { useAutoHeight } from "../hooks/useAutoHeight";
import { useCommandMenu } from "../hooks/useCommandMenu";
import { useFileDrop } from "../hooks/useFileDrop";
import { useMentionPicker } from "../hooks/useMentionPicker";
import { useSmartReplies } from "../hooks/useSmartReplies";
import { useUploads } from "../hooks/useUploads";
import { COMMANDS, isCommand, meetCommandProvider } from "../lib/commands";
import { drafts } from "../lib/drafts";
import { channelTitle } from "../lib/format";
import { emit } from "../lib/socket";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import Button, { IconButton } from "./Button";
import ComposerFiles from "./ComposerFiles";
import EmojiPopover, { preloadEmojiPicker } from "./EmojiPopover";
import CommandMenu from "./CommandMenu";
import { AttachIcon, SmileIcon } from "./icons";
import MentionMenu from "./MentionMenu";
import SmartReplies from "./SmartReplies";

const MAX_TEXT = 4000;
const TYPING_REPEAT = 2500; // send typing:start at most this often
const TYPING_IDLE = 3000; // no key pressed for this long = stopped typing

// The message box of a channel, or of a thread when parentId is set.
// Slash commands only work in the channel's box. onMeet runs "/meet google" and "/meet teams".
export default function Composer({ channel, parentId, onMeet }) {
  const sendMessage = useChatStore((state) => state.sendMessage);
  const runCommand = useChatStore((state) => state.runCommand);
  const editLast = useChatStore((state) => state.editLast);
  const connected = useChatStore((state) => state.connected);
  const isThread = Boolean(parentId);
  const draftKey = parentId || channel._id; // a thread keeps its own unsent text and files
  const [text, setText] = useState(() => drafts.get(draftKey) || "");
  const [pickerAnchor, setPickerAnchor] = useState(null); // set while the emoji picker is open
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const menuId = useId();
  const uploads = useUploads(draftKey);
  const dragging = useFileDrop(uploads.add, !isThread);
  const typing = useTypingEvents(channel._id);
  const mentions = useMentionPicker(useMentionPeople(channel));
  const commands = useCommandMenu(!isThread);
  const menu = commands.open ? commands : mentions; // at most one of the two lists is open
  const [blocked, setBlocked] = useState(""); // why the toxicity filter refused the last message
  const [sending, setSending] = useState(0); // how many of my messages are still waiting for the server

  const hasContent = text.trim() !== "" || uploads.files.length > 0;
  const canSend = connected && hasContent && !uploads.uploading;
  const left = MAX_TEXT - text.length;
  const placeholder = isThread ? "Reply…" : `Message ${channelTitle(channel)}`;
  // Suggestions only in the channel (not in threads), and only while the box is empty.
  const smartReplies = useSmartReplies(channel, !isThread && !hasContent);
  // After "/poll " a line above the box shows how to write the rest.
  const usage = !isThread ? findUsage(text) : null;

  function updateText(value) {
    drafts.set(draftKey, value);
    setText(value);
    setBlocked(""); // they are changing the text, so the old notice no longer applies
  }

  useAutoHeight(inputRef, text);

  function handleChange(event) {
    const { value, selectionStart } = event.target;
    updateText(value);
    mentions.update(value, selectionStart);
    commands.update(value, selectionStart);
    // Commands are not messages, so the others don't see "typing…" for them.
    if (value.trim() && !isCommand(value)) typing.start();
    else typing.stop();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSend) return;

    const sent = text;
    // A command (no files attached): run it instead of sending it. "/meet google|teams" runs here
    // in the browser, still inside the key press, so the new tab or Google's popup is allowed.
    const command = !isThread && isCommand(sent) && uploads.files.length === 0;
    const meetProvider = command ? meetCommandProvider(sent) : null;
    const attachments = command ? [] : uploads.take();
    updateText("");
    mentions.close();
    commands.close();
    typing.stop();
    inputRef.current.focus();
    if (meetProvider && onMeet) return onMeet(meetProvider);
    setSending((count) => count + 1);
    try {
      if (command) await runCommand(channel._id, sent);
      else await sendMessage(channel._id, sent, attachments, parentId);
    } catch (error) {
      // Give everything back, in front of anything added in the meantime.
      uploads.putBack(attachments);
      const typed = drafts.get(draftKey);
      updateText(typed ? `${sent}\n${typed}` : sent);
      // Blocked by the toxicity filter: explain it right under the box instead of a toast.
      if (error.moderation) setBlocked(error.message);
      else toast.error(error.message);
    } finally {
      setSending((count) => count - 1);
    }
  }

  // Enter sends, Shift+Enter makes a new line. isComposing: Enter only confirms a word
  // in Hindi, Japanese and other input methods. The "@" list gets the keys first.
  function handleKeyDown(event) {
    if (commands.onKeyDown(event, insertCommand)) return;
    if (mentions.onKeyDown(event, insertMention)) return;
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) handleSubmit(event);
    if (event.key === "ArrowUp" && text === "" && !isThread) {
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

  // Puts new text in the box and the cursor at the given position.
  // flushSync = update the page now, so the new text is in the box before we place the cursor.
  function replaceText(value, cursor, beforeFocus = () => {}) {
    const input = inputRef.current;
    flushSync(() => {
      beforeFocus();
      if (value.length <= MAX_TEXT) updateText(value);
    });
    input.focus();
    input.setSelectionRange(cursor, cursor);
  }

  function insertEmoji(emoji) {
    const { selectionStart, selectionEnd } = inputRef.current;
    const value = text.slice(0, selectionStart) + emoji + text.slice(selectionEnd);
    // The picker must be gone before the text box can get the focus back.
    replaceText(value, selectionStart + emoji.length, () => setPickerAnchor(null));
  }

  // A suggested reply goes into the box with the cursor at the end. It is not sent.
  function pickSmartReply(reply) {
    replaceText(reply, reply.length);
  }

  function insertCommand(command) {
    const value = commands.pick(command);
    replaceText(value, value.length);
  }

  function insertMention(person) {
    const { value, cursor } = mentions.pick(person, text);
    replaceText(value, cursor);
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="relative px-5 pb-5">
        {commands.open ? (
          <CommandMenu id={menuId} matches={commands.matches} active={commands.active} onPick={insertCommand} />
        ) : mentions.open ? (
          <MentionMenu id={menuId} matches={mentions.matches} active={mentions.active} onPick={insertMention} />
        ) : null}
        {usage ? (
          <p className="mb-2 truncate pl-4 text-sm text-ink-soft">
            <span className="font-semibold text-ink">/{usage.name}</span> {usage.hint}
          </p>
        ) : null}
        <SmartReplies replies={smartReplies} onPick={pickSmartReply} />
        <div
          className={`rounded-3xl border bg-field p-1.5 ${blocked ? "border-danger" : "border-line focus-within:border-link"}`}
        >
          <ComposerFiles files={uploads.files} onRemove={uploads.remove} />
          <div className="flex items-end gap-1">
            <label htmlFor={isThread ? "thread-composer" : "composer"} className="sr-only">
              {isThread ? "Reply in thread" : `Message ${channelTitle(channel)}`}
            </label>
            <input ref={fileInputRef} type="file" multiple hidden onChange={handleFileInput} />
            <IconButton label="Attach files" onClick={() => fileInputRef.current.click()} className="rounded-full p-2.5">
              <AttachIcon />
            </IconButton>
            <textarea
              id={isThread ? "thread-composer" : "composer"}
              ref={inputRef}
              rows={1}
              autoFocus={window.matchMedia("(hover: hover)").matches} // on phones this would open the keyboard
              maxLength={MAX_TEXT}
              placeholder={placeholder}
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              onSelect={(event) => {
                mentions.update(event.target.value, event.target.selectionStart);
                commands.update(event.target.value, event.target.selectionStart);
              }}
              onBlur={() => {
                mentions.close();
                commands.close();
              }}
              onPaste={handlePaste}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={menu.open}
              aria-controls={menu.open ? menuId : undefined}
              aria-activedescendant={menu.open ? `${menuId}-${menu.active}` : undefined}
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
              {isThread ? "Reply" : "Send"}
            </Button>
          </div>
        </div>
        {blocked ? (
          <p role="alert" className="mt-2 px-4 text-sm text-danger">
            {blocked} Change the message to send it.
          </p>
        ) : sending > 0 ? (
          // While the toxicity filter checks a message it can take a few seconds. The line only fades in
          // after 0.6 s (index.css), so normal fast sends don't make it flicker.
          <p role="status" className="sending-hint mt-2 px-4 text-sm text-ink-soft">
            Sending…
          </p>
        ) : null}
      </form>

      {/* Outside of the form: Enter in the emoji search must not send the message. */}
      {pickerAnchor ? (
        <EmojiPopover anchor={pickerAnchor} onPick={insertEmoji} onClose={() => setPickerAnchor(null)} />
      ) : null}
      {dragging ? (
        // pointer-events-none: the overlay must not get drag events of its own, or it would flicker.
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-panel/90 p-5">
          <p className="rounded-3xl border-2 border-dashed border-link px-10 py-8 text-center text-xl font-semibold wrap-anywhere">
            Drop files to add them to your message
          </p>
        </div>
      ) : null}
    </>
  );
}

// "/poll Wh" → the poll command, so its usage can be shown. Only for commands that take more text.
function findUsage(text) {
  const match = text.match(/^\/(\S+)\s/);
  const command = match && COMMANDS.find((item) => item.name === match[1].toLowerCase());
  return command?.hint ? command : null;
}

// Who can be mentioned here: only people who can read the channel (the server checks the same).
function useMentionPeople(channel) {
  const members = useWorkspaceStore((state) => state.members);
  const myId = useAuthStore((state) => state.user?._id);

  return useMemo(() => {
    let people = members;
    if (channel.type === "private") people = members.filter((member) => channel.memberIds?.includes(member._id));
    if (channel.type === "dm") people = members.filter((member) => member._id === channel.otherUser._id);
    return people.filter((person) => person._id !== myId && !person.isBot);
  }, [members, channel, myId]);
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
