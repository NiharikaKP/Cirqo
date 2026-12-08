import { useState } from "react";
import { getErrorMessage } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import { FormError } from "./FormParts";
import Modal from "./Modal";
import PeopleList from "./PeopleList";

// For private channels. Stays open, so several people can be added one after the other.
export default function AddPeopleModal({ channel, onClose }) {
  const members = useWorkspaceStore((state) => state.members);
  const addPerson = useWorkspaceStore((state) => state.addPerson);
  const myId = useAuthStore((state) => state.user?._id);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // Cirqo Bot can't be messaged or added: it only posts.
  const others = members.filter((member) => member._id !== myId && !member.isBot);

  async function pick(person) {
    setError("");
    setBusyId(person._id);
    try {
      await addPerson(channel._id, person._id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setBusyId(null);
  }

  return (
    <Modal title={`Add people to ${channel.name}`} onClose={onClose}>
      {others.length > 0 ? (
        <PeopleList
          people={others}
          busyId={busyId}
          isDone={(person) => channel.memberIds.includes(person._id)}
          doneText="In this channel"
          onPick={pick}
        />
      ) : (
        <p className="text-ink-soft">
          You're the only one in this workspace so far. Use the invite link to bring people in.
        </p>
      )}
      <FormError message={error} />
    </Modal>
  );
}
