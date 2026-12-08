import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import Button from "./Button";
import { FormError } from "./FormParts";
import Modal from "./Modal";
import PeopleList from "./PeopleList";

// Choose a person, then the conversation with them opens.
export default function NewDmModal({ workspaceId, onInvite, onClose }) {
  const members = useWorkspaceStore((state) => state.members);
  const openDm = useWorkspaceStore((state) => state.openDm);
  const myId = useAuthStore((state) => state.user?._id);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  // Cirqo Bot can't be messaged or added: it only posts.
  const others = members.filter((member) => member._id !== myId && !member.isBot);

  async function pick(person) {
    setError("");
    setBusyId(person._id);
    try {
      const dm = await openDm(person._id);
      navigate(`/w/${workspaceId}/${dm._id}`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusyId(null);
    }
  }

  return (
    <Modal title="New message" onClose={onClose}>
      {others.length > 0 ? (
        <>
          <PeopleList people={others} busyId={busyId} onPick={pick} />
          <FormError message={error} />
        </>
      ) : (
        <>
          <p className="mb-5 text-ink-soft">You're the only one in this workspace so far.</p>
          <Button data-autofocus onClick={onInvite} className="w-full py-3">
            Invite people
          </Button>
        </>
      )}
    </Modal>
  );
}
