import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useMarkRead } from "../hooks/useMarkRead";
import { getErrorMessage } from "../lib/api";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import AddPeopleModal from "./AddPeopleModal";
import Button from "./Button";
import ChatHeader from "./ChatHeader";
import Composer from "./Composer";
import { FormError } from "./FormParts";
import MessageList from "./MessageList";
import Modal from "./Modal";
import TypingIndicator from "./TypingIndicator";

// One open channel: header, messages and composer. It is mounted again for every channel (key).
export default function ChatPane({ channel, onOpenMenu, onInvite }) {
  const openChannel = useChatStore((state) => state.openChannel);
  const closeChannel = useChatStore((state) => state.closeChannel);
  const leaveChannel = useWorkspaceStore((state) => state.leaveChannel);
  const navigate = useNavigate();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [addPeople, setAddPeople] = useState(false);
  useMarkRead(channel);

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
    <>
      <ChatHeader
        channel={channel}
        onOpenMenu={onOpenMenu}
        onLeave={handleLeave}
        onAddPeople={() => setAddPeople(true)}
      />
      <MessageList channel={channel} onInvite={onInvite} />
      <TypingIndicator />
      {channel.isMember ? <Composer channel={channel} /> : <JoinBar channel={channel} />}

      {confirmLeave ? (
        <LeaveModal channel={channel} onLeave={leave} onClose={() => setConfirmLeave(false)} />
      ) : null}
      {addPeople ? <AddPeopleModal channel={channel} onClose={() => setAddPeople(false)} /> : null}
    </>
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
