import { formatDistanceToNow } from "date-fns";
import { useEffect, useId, useState } from "react";
import { API_URL, getErrorMessage } from "../lib/api";
import { useWorkspaceStore } from "../store/workspaceStore";
import Button from "./Button";
import { FormError, TextField } from "./FormParts";
import Modal from "./Modal";

// Workspace admins only. An incoming webhook is a secret URL: any tool that sends { "text": "…" }
// to it posts that text into one channel, as a bot with the name chosen here.
export default function IntegrationsModal({ workspace, onClose }) {
  const listWebhooks = useWorkspaceStore((state) => state.listWebhooks);
  const deleteWebhook = useWorkspaceStore((state) => state.deleteWebhook);
  const [webhooks, setWebhooks] = useState(null); // null = loading
  const [created, setCreated] = useState(null); // { webhook, token }, shown once
  const [error, setError] = useState("");

  useEffect(() => {
    listWebhooks()
      .then(setWebhooks)
      .catch((err) => setError(getErrorMessage(err)));
  }, [listWebhooks]);

  function handleCreated(result) {
    setCreated(result);
    setWebhooks((current) => [result.webhook, ...(current || [])]);
  }

  async function revoke(webhook) {
    setError("");
    try {
      await deleteWebhook(webhook._id);
      setWebhooks((current) => current.filter((item) => item._id !== webhook._id));
      if (created?.webhook._id === webhook._id) setCreated(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Modal title={`Integrations for ${workspace.name}`} wide onClose={onClose}>
      <p className="mb-5 text-ink-soft">
        Let other tools post into a channel, for example a message when a deploy finishes. Each webhook gets a
        secret URL: anything sent to it appears in the channel as a bot.
      </p>

      {created ? <NewWebhookUrl result={created} onDone={() => setCreated(null)} /> : <CreateForm onCreated={handleCreated} />}

      <h3 className="mt-6 mb-2 text-lg font-semibold">Webhooks</h3>
      <FormError message={error} />
      {webhooks === null && !error ? <p className="text-ink-soft">Loading…</p> : null}
      {webhooks?.length === 0 ? <p className="text-ink-soft">No webhooks yet. Create one above.</p> : null}
      <ul className="divide-y divide-line">
        {webhooks?.map((webhook) => (
          <WebhookRow key={webhook._id} webhook={webhook} onRevoke={revoke} />
        ))}
      </ul>
    </Modal>
  );
}

function CreateForm({ onCreated }) {
  const channels = useWorkspaceStore((state) => state.channels);
  const createWebhook = useWorkspaceStore((state) => state.createWebhook);
  // Channels I can see: public ones and private ones I'm in (DMs can't have webhooks).
  const [channelId, setChannelId] = useState(() => channels.find((item) => item.name === "general")?._id || "");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectId = useId();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onCreated(await createWebhook(channelId, name));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line p-4">
      <TextField
        label="Bot name"
        hint="Shown as the sender of its messages."
        placeholder="Deploy bot"
        maxLength={40}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <div>
        <label htmlFor={selectId} className="mb-1.5 block font-medium">
          Posts to
        </label>
        <select
          id={selectId}
          value={channelId}
          onChange={(event) => setChannelId(event.target.value)}
          className="w-full rounded-xl border border-line bg-field px-4 py-3 outline-none focus:border-link focus:ring-2 focus:ring-link/30"
        >
          {channels.map((channel) => (
            <option key={channel._id} value={channel._id}>
              {channel.type === "private" ? `${channel.name} (private)` : `#${channel.name}`}
            </option>
          ))}
        </select>
      </div>
      <FormError message={error} />
      <Button type="submit" disabled={busy || !name.trim() || !channelId}>
        {busy ? "Creating…" : "Create webhook"}
      </Button>
    </form>
  );
}

// The URL and a ready-to-run example. The server never shows the token again.
function NewWebhookUrl({ result, onDone }) {
  const url = `${API_URL || window.location.origin}/api/hooks/${result.token}`;
  const curl = `curl -X POST "${url}" -H "Content-Type: application/json" -d '{"text": "Deploy finished"}'`;

  return (
    <div className="space-y-4 rounded-2xl border border-accent p-4">
      <p className="font-semibold">
        Copy this URL now. For safety, Cirqo can't show it again.
      </p>
      <CopyField label="Webhook URL" value={url} />
      <CopyField label="Try it from a terminal" value={curl} multiline />
      <Button variant="quiet" onClick={onDone}>
        Done
      </Button>
    </div>
  );
}

function CopyField({ label, value, multiline = false }) {
  const [copied, setCopied] = useState(false);
  const id = useId();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      document.getElementById(id).select(); // the browser blocked it: select, so Ctrl+C works
    }
  }

  const Field = multiline ? "textarea" : "input";
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="flex items-start gap-2">
        <Field
          id={id}
          readOnly
          value={value}
          rows={multiline ? 3 : undefined}
          onFocus={(event) => event.target.select()}
          className="min-w-0 flex-1 resize-none rounded-xl border border-line bg-field px-3 py-2 font-mono text-sm outline-none focus:border-link"
        />
        <Button variant="quiet" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

function WebhookRow({ webhook, onRevoke }) {
  const [confirming, setConfirming] = useState(false);
  const used = webhook.lastUsedAt
    ? `Last used ${formatDistanceToNow(new Date(webhook.lastUsedAt), { addSuffix: true })}.`
    : "Not used yet.";

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {webhook.name} <span className="font-normal text-ink-soft">posts to #{webhook.channelName}</span>
        </p>
        <p className="text-sm text-ink-soft">
          Created by {webhook.createdBy?.name || "a former member"}. {used}
        </p>
      </div>
      {confirming ? (
        <div className="flex gap-2">
          <Button variant="quiet" onClick={() => setConfirming(false)}>
            Keep
          </Button>
          <Button variant="danger" onClick={() => onRevoke(webhook)}>
            Revoke
          </Button>
        </div>
      ) : (
        <Button variant="quiet" onClick={() => setConfirming(true)} aria-label={`Revoke ${webhook.name}`}>
          Revoke
        </Button>
      )}
    </li>
  );
}
