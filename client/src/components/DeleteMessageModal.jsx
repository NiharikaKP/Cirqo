import { useState } from "react";
import { useChatStore } from "../store/chatStore";
import Button from "./Button";
import { FormError } from "./FormParts";
import Modal from "./Modal";

export default function DeleteMessageModal({ message, onClose }) {
  const deleteMessage = useChatStore((state) => state.deleteMessage);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileCount = message.attachments.length;

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await deleteMessage(message);
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Delete this message?" onClose={onClose}>
      <div className="mb-5 rounded-xl bg-raised px-4 py-3">
        {message.text ? (
          <p className="line-clamp-4 wrap-anywhere whitespace-pre-wrap">{message.text}</p>
        ) : null}
        {fileCount > 0 ? (
          <p className="text-ink-soft">{fileCount === 1 ? "1 file" : `${fileCount} files`}</p>
        ) : null}
      </div>
      <p className="mb-5 text-ink-soft">
        It disappears for everyone{message.replyCount > 0 ? ". Its replies stay" : ""}. You can't undo this.
      </p>
      <FormError message={error} />
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="quiet" data-autofocus onClick={onClose}>
          Keep
        </Button>
        <Button variant="danger" disabled={busy} onClick={confirm}>
          {busy ? "Deleting…" : "Delete message"}
        </Button>
      </div>
    </Modal>
  );
}
