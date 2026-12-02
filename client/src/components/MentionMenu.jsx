import { mentionToken } from "../lib/mentions";
import Avatar from "./Avatar";

// The list of people above the composer while typing "@...".
// onMouseDown + preventDefault: clicking must not take the focus away from the text box.
export default function MentionMenu({ id, matches, active, onPick }) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label="People to mention"
      className="absolute right-5 bottom-full left-5 z-10 mb-2 overflow-hidden rounded-2xl border border-line bg-panel p-1.5"
    >
      {matches.map((person, index) => (
        <li
          key={person._id}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(person);
          }}
          className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 ${
            index === active ? "bg-selected text-on-selected" : "hover:bg-raised"
          }`}
        >
          <Avatar name={person.name} url={person.avatar} size={26} />
          <span className="min-w-0 truncate font-medium">{person.name}</span>
          <span className="ml-auto min-w-0 shrink truncate text-sm opacity-75">{mentionToken(person.name)}</span>
        </li>
      ))}
    </ul>
  );
}
