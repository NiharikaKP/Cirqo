import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

// Narrow strip on the far left: one round button per workspace.
export default function WorkspaceRail({ workspaces, activeId, onSelect }) {
  return (
    <nav aria-label="Workspaces" className="flex w-17 shrink-0 flex-col items-center gap-3 bg-rail py-4">
      <Logo size={30} />
      <ul className="mt-2 space-y-3">
        {workspaces.map((workspace) => {
          const active = workspace._id === activeId;
          return (
            <li key={workspace._id}>
              <button
                type="button"
                title={workspace.name}
                aria-label={workspace.name}
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(workspace._id)}
                className={`flex size-11 items-center justify-center rounded-full font-display text-lg font-semibold ${
                  active
                    ? "bg-accent text-on-accent ring-2 ring-accent ring-offset-2 ring-offset-rail"
                    : "bg-raised text-ink hover:bg-selected hover:text-on-selected"
                }`}
              >
                {workspace.name[0].toUpperCase()}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto">
        <ThemeToggle />
      </div>
    </nav>
  );
}
