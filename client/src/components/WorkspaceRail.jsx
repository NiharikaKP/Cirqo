import { NavLink } from "react-router-dom";
import { useWorkspaceStore } from "../store/workspaceStore";
import { PlusIcon } from "./icons";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

// Narrow strip on the far left: one round button per workspace.
export default function WorkspaceRail({ onAdd }) {
  const workspaces = useWorkspaceStore((state) => state.workspaces);

  return (
    <nav aria-label="Workspaces" className="flex w-17 shrink-0 flex-col items-center gap-3 bg-rail py-4">
      <Logo size={30} />
      <ul className="flex min-h-0 flex-col items-center gap-3 overflow-y-auto px-2 py-2">
        {workspaces.map((workspace) => (
          <li key={workspace._id}>
            <NavLink
              to={`/w/${workspace._id}`}
              title={workspace.name}
              aria-label={workspace.name}
              className={({ isActive }) =>
                `flex size-11 items-center justify-center rounded-full font-display text-lg font-semibold ${
                  isActive
                    ? "bg-accent text-on-accent ring-2 ring-accent ring-offset-2 ring-offset-rail"
                    : "bg-raised text-ink hover:bg-selected hover:text-on-selected"
                }`
              }
            >
              {/* Array.from keeps an emoji in one piece */}
              {Array.from(workspace.name)[0].toUpperCase()}
            </NavLink>
          </li>
        ))}
      </ul>
      <button
        type="button"
        title="Add a workspace"
        aria-label="Add a workspace"
        onClick={onAdd}
        className="press flex size-11 shrink-0 items-center justify-center rounded-full border border-dashed border-ink-soft/60 text-ink-soft hover:bg-raised hover:text-ink"
      >
        <PlusIcon />
      </button>
      <div className="mt-auto">
        <ThemeToggle />
      </div>
    </nav>
  );
}
