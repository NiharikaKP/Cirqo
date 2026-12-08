import { useState } from "react";
import api, { getErrorMessage } from "../lib/api";
import { channelTitle } from "../lib/format";
import { getTeamsAccount, meetingProvider, PROVIDERS, setTeamsAccount } from "../lib/meetings";
import Button from "./Button";
import { FormError, TextField } from "./FormParts";
import Modal from "./Modal";

// Teams: first "which Microsoft account?" (remembered), then for both providers:
// open the meeting in a new tab, copy its link, paste it here, and Cirqo posts the meeting card.
export default function MeetLinkModal({ channel, provider, step, initialError, onStep, onClose }) {
  const { name, startUrl, example } = PROVIDERS[provider];
  const [link, setLink] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState(getTeamsAccount);

  // A click: the browser allows the new tab.
  function chooseAccount(choice) {
    setTeamsAccount(choice);
    setAccount(choice);
    window.open(startUrl(choice, channelTitle(channel)), "_blank", "noopener");
    onStep("paste");
  }

  async function share(event) {
    event.preventDefault();
    if (meetingProvider(link) !== provider) {
      return setError(`That isn't a ${name} meeting link. It looks like ${example}`);
    }
    setBusy(true);
    setError("");
    try {
      await api.post(`/channels/${channel._id}/meetings`, { provider, url: link.trim() });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  if (step === "choose") {
    return (
      // key: a new dialog for each step, so the focus moves to the new step's first field.
      <Modal key="choose" title="Which Microsoft account do you use?" onClose={onClose}>
        <p className="mb-5 text-ink-soft">Cirqo opens Teams with it. You only choose this once.</p>
        <div className="flex flex-col gap-3">
          <Button data-autofocus onClick={() => chooseAccount("personal")} className="py-3">
            Personal account (Outlook, Hotmail)
          </Button>
          <Button variant="quiet" onClick={() => chooseAccount("work")} className="py-3">
            Work or school account
          </Button>
        </div>
      </Modal>
    );
  }

  const openUrl = startUrl(account, channelTitle(channel));
  return (
    <Modal key="paste" title={`Share a ${name} meeting`} onClose={onClose}>
      <form onSubmit={share} className="space-y-4">
        <ol className="list-decimal space-y-1 pl-5 text-ink-soft">
          <li>
            Start the meeting in the tab that opened. No tab?{" "}
            <a href={openUrl} target="_blank" rel="noopener noreferrer" className="text-link underline underline-offset-4">
              Open {name}
            </a>
          </li>
          <li>Copy the meeting link and paste it here.</li>
        </ol>
        <TextField
          label="Meeting link"
          data-autofocus
          autoComplete="off"
          placeholder={example}
          value={link}
          onChange={(event) => {
            setLink(event.target.value);
            setError("");
          }}
        />
        <FormError message={error} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {provider === "teams" ? (
            <button type="button" onClick={() => onStep("choose")} className="text-sm text-link underline underline-offset-4">
              Use another kind of Microsoft account
            </button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={busy || !link.trim()}>
            {busy ? "Sharing…" : "Share meeting"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
