import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMarkRead } from "../hooks/useMarkRead";
import { useMeet } from "../hooks/useMeet";
import { getErrorMessage } from "../lib/api";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import AddPeopleModal from "./AddPeopleModal";
import Button from "./Button";
import CatchUpModal from "./CatchUpModal";
import ChatHeader from "./ChatHeader";
import Composer from "./Composer";
import { FormError } from "./FormParts";
import MessageList from "./MessageList";
import Modal from "./Modal";
import ThreadPanel from "./ThreadPanel";
import TypingIndicator from "./TypingIndicator";

// One open channel: header, messages and composer, and the open thread on the right.
// It is mounted again for every channel (key).
// The URL holds the open thread (?thread=<messageId>) and a message to jump to (?msg=<messageId>),
// so the browser's back button closes a thread, and search results are just links.
export default function ChatPane({ channel, menuOpen, onOpenMenu, onInvite, onSearch }) {
  const openChannel = useChatStore((state) => state.openChannel);
  const closeChannel = useChatStore((state) => state.closeChannel);
  const leaveChannel = useWorkspaceStore((state) => state.leaveChannel);
  const navigate = useNavigate();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [addPeople, setAddPeople] = useState(false);
  const [catchUp, setCatchUp] = useState(false);
  const [params, setParams] = useSearchParams();
  const threadId = params.get("thread");
  const jumpTo = params.get("msg");
  // Opening the channel marks it as read within a moment. Catch me up needs what it was before.
  const [readBefore] = useState(() => ({ at: channel.lastReadAt, unread: channel.unreadCount }));
  useMarkRead(channel);
  const meet = useMeet(channel);
  // Cirqo Bot only sends reminders into its DM. It can't read anything sent there.
  const isBotDm = channel.type === "dm" && channel.otherUser.isBot;
  const canMeet = channel.isMember && !isBotDm;

  const openThread = useCallback((message) => setParams({ thread: message._id }), [setParams]);
  const closeThread = useCallback(() => setParams({}), [setParams]);
  const clearJump = useCallback(() => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("msg");
        return next;
      },
      { replace: true }
    );
  }, [setParams]);

  useEffect(() => {
    openChannel(channel._id);
    return () => closeChannel(channel._id);
  }, [channel._id, openChannel, closeChannel]);

  async function leave() {
    try {
      await leaveChannel(channel._id);
      toast.success(`You left ${channel.name}`);
      navigate(`/w/${channel.workspaceId}`, { replace: true });
      return "";
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  async function handleLeave() {
    // Anyone can rejoin a public channel, so only private ones need a second look.
    if (channel.type === "private") return setConfirmLeave(true);
    const error = await leave();
    if (error) toast.error(error);
  }

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          channel={channel}
          menuOpen={menuOpen}
          onOpenMenu={onOpenMenu}
          onLeave={handleLeave}
          onAddPeople={() => setAddPeople(true)}
          onCatchUp={() => setCatchUp(true)}
          onSearch={onSearch}
          onMeet={canMeet ? meet.start : null}
        />
        <MessageList
          channel={channel}
          onInvite={onInvite}
          onOpenThread={openThread}
          jumpTo={threadId ? null : jumpTo}
          onJumped={clearJump}
        />
        <TypingIndicator />
        {isBotDm ? (
          <p className="mx-5 mb-5 rounded-3xl bg-raised px-5 py-3 text-ink-soft">
            Cirqo Bot sends your reminders here. To talk to it, type /help in any channel.
          </p>
        ) : channel.isMember ? (
          <Composer channel={channel} onMeet={meet.start} />
        ) : (
          <JoinBar channel={channel} />
        )}
      </div>

      {threadId ? (
        <ThreadPanel
          key={threadId}
          channel={channel}
          parentId={threadId}
          jumpTo={jumpTo}
          onJumped={clearJump}
          onClose={closeThread}
        />
      ) : null}

      {confirmLeave ? (
        <LeaveModal channel={channel} onLeave={leave} onClose={() => setConfirmLeave(false)} />
      ) : null}
      {addPeople ? <AddPeopleModal channel={channel} onClose={() => setAddPeople(false)} /> : null}
      {meet.modal}
      {catchUp ? <CatchUpModal channel={channel} readBefore={readBefore} onClose={() => setCatchUp(false)} /> : null}
    </div>
  );
}

// Instead of the composer, while looking at a public channel we haven't joined.
function JoinBar({ channel }) {
  const joinChannel = useWorkspaceStore((state) => state.joinChannel);
  const [busy, setBusy] = useState(false);

  async function join() {
    setBusy(true);
    try {
      await joinChannel(channel._id);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setBusy(false);
    }
  }

  return (
    <div className="mx-5 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-raised py-3 pr-3 pl-5">
      <p>Join this channel to send messages.</p>
      <Button onClick={join} disabled={busy}>
        {busy ? "Joining…" : "Join channel"}
      </Button>
    </div>
  );
}

function LeaveModal({ channel, onLeave, onClose }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    const message = await onLeave();
    if (message) {
      setError(message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Leave ${channel.name}?`} onClose={onClose}>
      <p className="mb-5 text-ink-soft">This channel is private. You can only come back if a member adds you.</p>
      <FormError message={error} />
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="quiet" data-autofocus onClick={onClose}>
          Stay
        </Button>
        <Button variant="danger" disabled={busy} onClick={confirm}>
          {busy ? "Leaving…" : "Leave channel"}
        </Button>
      </div>
    </Modal>
  );
}
