import { SparkleIcon } from "./icons";

// Suggested answers above the composer. Clicking one puts it in the message box (it is not sent).
export default function SmartReplies({ replies, onPick }) {
  if (replies.length === 0) return null;

  return (
    <div role="group" aria-label="Suggested replies" className="smart-replies mb-2 flex flex-wrap items-center gap-2 pl-1">
      {/* Filled ice blue = AI, like the Catch me up button (ice blue text is too pale on the light theme). */}
      <span className="rounded-full bg-ai p-1 text-on-ai" title="Suggested by AI">
        <SparkleIcon size={14} />
      </span>
      {replies.map((reply) => (
        <button
          key={reply}
          type="button"
          // mousedown would take the focus away from the message box before the click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(reply)}
          className="max-w-full truncate rounded-full border border-ai/50 bg-ai/10 px-3.5 py-1 text-sm press transition-colors hover:bg-ai/25"
        >
          {reply}
        </button>
      ))}
    </div>
  );
}
