import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage } from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";
import { FormError, SubmitButton, TextField } from "./FormParts";
import Modal from "./Modal";

const TYPES = [
  { value: "public", label: "Public", hint: "Everyone in the workspace can find and join it." },
  { value: "private", label: "Private", hint: "Only its members can see it." },
];

export default function CreateChannelModal({ onClose }) {
  const createChannel = useWorkspaceStore((state) => state.createChannel);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [type, setType] = useState("public");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const channel = await createChannel(name, type);
      navigate(`/w/${channel.workspaceId}/${channel._id}`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title="Create a channel" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField
          label="Channel name"
          hint="Lowercase letters, numbers and hyphens, like project-ideas."
          data-autofocus
          autoComplete="off"
          required
          maxLength={40}
          value={name}
          // Spaces become hyphens while typing. The server does the full clean-up.
          onChange={(event) => setName(event.target.value.toLowerCase().replace(/\s+/g, "-"))}
        />
        <fieldset className="space-y-2">
          <legend className="mb-1.5 font-medium">Who can see it?</legend>
          {TYPES.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-4 py-3 has-checked:border-link has-checked:bg-raised"
            >
              <input
                type="radio"
                name="type"
                value={option.value}
                checked={type === option.value}
                onChange={() => setType(option.value)}
                className="mt-1 size-4 shrink-0 accent-accent"
              />
              <span>
                <span className="block font-medium">{option.label}</span>
                <span className="text-sm text-ink-soft">{option.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <FormError message={error} />
        <SubmitButton busy={busy} busyText="Creating channel…">
          Create channel
        </SubmitButton>
      </form>
    </Modal>
  );
}
