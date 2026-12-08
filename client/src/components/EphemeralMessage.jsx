import { BotAvatar, BotBadge } from "./Bot";
import { IconButton } from "./Button";
import { CloseIcon, EyeOffIcon } from "./icons";

// An answer from Cirqo Bot that only I can see (/help, /ask, /summarize…). It isn't saved anywhere,
// so it disappears when I dismiss it, open another channel or reload.
export default function EphemeralMessage({ ephemeral, onDismiss }) {
  return (
    <li className="mt-4 flex gap-3 rounded-2xl border border-ai/40 bg-ai/8 py-3 pr-2 pl-3">
      <BotAvatar size={38} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold">Cirqo Bot</span>
          <BotBadge />
          <span className="flex items-center gap-1 text-sm text-ink-soft">
            <EyeOffIcon size={14} />
            Only visible to you
          </span>
        </p>
        <p
          className={`mt-0.5 max-w-[75ch] wrap-anywhere whitespace-pre-wrap ${
            ephemeral.pending ? "animate-pulse text-ink-soft" : ""
          }`}
        >
          {ephemeral.text}
        </p>
      </div>
      <IconButton label="Dismiss" onClick={() => onDismiss(ephemeral._id)} className="self-start">
        <CloseIcon size={16} />
      </IconButton>
    </li>
  );
}
