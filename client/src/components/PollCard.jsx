import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthStore } from "../store/authStore";
import { useChatStore } from "../store/chatStore";
import { useWorkspaceStore } from "../store/workspaceStore";
import { CheckIcon } from "./icons";

// A poll made with /poll. Votes arrive live (message:updated). One vote per person:
// clicking another option moves my vote, clicking mine again takes it back.
export default function PollCard({ message, canVote }) {
  const myId = useAuthStore((state) => state.user?._id);
  const members = useWorkspaceStore((state) => state.members);
  const votePoll = useChatStore((state) => state.votePoll);
  const [busy, setBusy] = useState(false);

  const { options } = message.poll;
  const total = options.reduce((sum, option) => sum + option.userIds.length, 0);
  // The text is "Poll: <question>\n1. …", so the question is its first line.
  const question = message.text.split("\n")[0].replace(/^Poll: /, "");

  async function vote(index) {
    setBusy(true);
    try {
      await votePoll(message, index);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  // Shown when hovering an option: who voted for it.
  function voters(option) {
    const names = option.userIds.map((id) => members.find((member) => member._id === id)?.name).filter(Boolean);
    return names.length > 0 ? names.join(", ") : "No votes yet";
  }

  return (
    <div className="mt-1 max-w-md rounded-2xl border border-line p-4">
      <p className="font-semibold wrap-anywhere">{question}</p>
      <ul className="mt-3 space-y-2">
        {options.map((option, index) => {
          const mine = option.userIds.includes(myId);
          const count = option.userIds.length;
          return (
            <li key={index}>
              <button
                type="button"
                disabled={!canVote || busy}
                aria-pressed={mine}
                title={voters(option)}
                onClick={() => vote(index)}
                className={`press relative w-full overflow-hidden rounded-xl border text-left ${
                  mine ? "border-accent" : "border-line enabled:hover:border-link"
                }`}
              >
                {/* The bar grows from the left with the share of votes. scale (not width) animates smoothly. */}
                <span
                  aria-hidden="true"
                  style={{ scale: `${total ? count / total : 0} 1` }}
                  className={`poll-bar absolute inset-0 origin-left ${mine ? "bg-accent/30" : "bg-raised"}`}
                />
                <span className="relative flex items-center gap-2 px-3 py-2">
                  {mine ? <CheckIcon size={16} /> : null}
                  <span className="min-w-0 flex-1 wrap-anywhere">{option.text}</span>
                  <span className="text-sm font-semibold tabular-nums">{count}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-ink-soft">
        {total === 0 ? "No votes yet." : total === 1 ? "1 vote." : `${total} votes.`}
        {canVote && options.some((option) => option.userIds.includes(myId)) ? " Click your choice again to take your vote back." : ""}
      </p>
    </div>
  );
}
