import { useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";
import Button from "./Button";
import { FormError, TextField } from "./FormParts";
import Modal from "./Modal";

export default function InviteModal({ workspace, onClose }) {
  const getInviteCode = useWorkspaceStore((state) => state.getInviteCode);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    getInviteCode()
      .then((code) => setLink(`${window.location.origin}/join/${code}`))
      .catch((err) => setError(getErrorMessage(err)));
  }, [getInviteCode]);

  async function copy() {
    if (!link) return; // still loading
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // The browser blocked the clipboard: select the link so Ctrl+C works.
      boxRef.current.querySelector("input").select();
      setError("Your browser blocked copying. The link is selected, press Ctrl+C");
    }
  }

  return (
    <Modal title={`Invite people to ${workspace.name}`} onClose={onClose}>
      <div ref={boxRef} className="space-y-4">
        <TextField
          label="Invite link"
          hint="Anyone with this link can join, so share it only with your team."
          readOnly
          value={link}
          placeholder="Loading link…"
          onFocus={(event) => event.target.select()}
        />
        <FormError message={error} />
        <Button onClick={copy} data-autofocus className="w-full py-3">
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </Modal>
  );
}
