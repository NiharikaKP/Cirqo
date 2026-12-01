import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage } from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";
import Button from "./Button";
import { FormError, SubmitButton, TextField } from "./FormParts";

// Create a workspace, or open an invite link. Used on the welcome page and in a modal.
export default function WorkspaceForms({ onDone = () => {} }) {
  return (
    <>
      <CreateForm onDone={onDone} />
      <div className="my-7 flex items-center gap-4 text-sm text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <InviteForm onDone={onDone} />
    </>
  );
}

function CreateForm({ onDone }) {
  const createWorkspace = useWorkspaceStore((state) => state.createWorkspace);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const workspace = await createWorkspace(name);
      navigate(`/w/${workspace._id}`);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Workspace name"
        hint="Your club, project group or team."
        data-autofocus
        autoComplete="off"
        required
        minLength={2}
        maxLength={50}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <FormError message={error} />
      <SubmitButton busy={busy} busyText="Creating workspace…">
        Create workspace
      </SubmitButton>
    </form>
  );
}

function InviteForm({ onDone }) {
  const navigate = useNavigate();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    // Works with the whole link or only the code: take whatever comes after the last slash.
    const code = link.trim().replace(/\/+$/, "").split("/").pop().toLowerCase();
    if (!/^[a-z0-9]{8}$/.test(code)) {
      setError("That doesn't look like a Cirqo invite link. Check it and paste it again");
      return;
    }
    navigate(`/join/${code}`);
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <TextField
        label="Invite link"
        hint="Somebody sent you one? Paste it here."
        autoComplete="off"
        required
        value={link}
        onChange={(event) => setLink(event.target.value)}
      />
      <FormError message={error} />
      <Button type="submit" variant="quiet" className="w-full py-3">
        Open invite
      </Button>
    </form>
  );
}
