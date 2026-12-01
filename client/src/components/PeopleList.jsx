import { useState } from "react";
import { useWorkspaceStore } from "../store/workspaceStore";
import Avatar from "./Avatar";
import { TextField } from "./FormParts";
import OnlineDot from "./OnlineDot";

// Searchable list of people to choose from. isDone marks people who can't be chosen (any more).
export default function PeopleList({ people, busyId, isDone = () => false, doneText, onPick }) {
  const onlineIds = useWorkspaceStore((state) => state.onlineIds);
  const [query, setQuery] = useState("");

  // Online people first, then by name.
  const online = new Set(onlineIds);
  const words = query.trim().toLowerCase();
  const found = people
    .filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(words))
    .sort((a, b) => online.has(b._id) - online.has(a._id) || a.name.localeCompare(b.name));

  return (
    <>
      <TextField
        label="Search people"
        data-autofocus
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <ul className="-mx-3 mt-4 h-72 overflow-y-auto">
        {found.map((person) => {
          const done = isDone(person);
          return (
            <li key={person._id}>
              <button
                type="button"
                disabled={done || busyId !== null}
                onClick={() => onPick(person)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left enabled:hover:bg-raised"
              >
                <Avatar name={person.name} url={person.avatar} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium">{person.name}</span>
                    <OnlineDot online={online.has(person._id)} />
                  </span>
                  <span className="block truncate text-sm text-ink-soft">{person.email}</span>
                </span>
                {done ? <span className="text-sm text-ink-soft">{doneText}</span> : null}
              </button>
            </li>
          );
        })}
        {found.length === 0 ? (
          <li className="px-3 py-2 wrap-anywhere text-ink-soft">Nobody here matches "{query.trim()}".</li>
        ) : null}
      </ul>
    </>
  );
}
