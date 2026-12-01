import { useAuthStore } from "../store/authStore";
import { useWorkspaceStore } from "../store/workspaceStore";

// The row of emoji buttons below a message. Mine are highlighted, clicking one adds or removes me.
export default function Reactions({ reactions, disabled, onToggle }) {
  const members = useWorkspaceStore((state) => state.members);
  const myId = useAuthStore((state) => state.user?._id);

  function describe(userIds) {
    // My own name first, like "You, Riya Sharma"
    const others = userIds.filter((id) => id !== myId);
    const names = others.map((id) => members.find((member) => member._id === id)?.name || "Someone");
    return (others.length < userIds.length ? ["You", ...names] : names).join(", ");
  }

  return (
    <ul className="mt-1 flex flex-wrap gap-1.5">
      {reactions.map(({ emoji, userIds }) => {
        const mine = userIds.includes(myId);
        return (
          <li key={emoji}>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={mine}
              title={describe(userIds)}
              aria-label={`${emoji} ${userIds.length}: ${describe(userIds)}`}
              onClick={() => onToggle(emoji)}
              className={`press flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-sm ${
                mine
                  ? "border-link bg-selected font-semibold text-on-selected"
                  : "border-transparent bg-raised enabled:hover:border-line"
              }`}
            >
              <span aria-hidden="true">{emoji}</span>
              {userIds.length}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
