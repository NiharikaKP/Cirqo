// The list of slash commands above the composer while typing "/...".
// onMouseDown + preventDefault: clicking must not take the focus away from the text box.
export default function CommandMenu({ id, matches, active, onPick }) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label="Commands"
      className="absolute right-5 bottom-full left-5 z-10 mb-2 max-h-80 overflow-y-auto rounded-2xl border border-line bg-panel p-1.5"
    >
      {matches.map((command, index) => (
        <li
          key={command.name}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          onMouseDown={(event) => {
            event.preventDefault();
            onPick(command);
          }}
          className={`cursor-pointer rounded-xl px-3 py-1.5 ${
            index === active ? "bg-selected text-on-selected" : "hover:bg-raised"
          }`}
        >
          <p className="truncate">
            <span className="font-semibold">/{command.name}</span>
            {command.hint ? <span className="opacity-75"> {command.hint}</span> : null}
          </p>
          <p className="truncate text-sm opacity-75">{command.description}</p>
        </li>
      ))}
    </ul>
  );
}
