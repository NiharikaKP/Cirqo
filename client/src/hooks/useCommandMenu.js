import { useState } from "react";
import { COMMANDS, findCommandQuery } from "../lib/commands";

// The "/" menu of the channel composer. Works like useMentionPicker: the composer calls update()
// when the text changes and gives keys to onKeyDown first.
export function useCommandMenu(enabled) {
  const [query, setQuery] = useState(null); // what follows "/" while the first word is typed
  const [active, setActive] = useState(0);

  const matches = enabled && query !== null ? COMMANDS.filter((command) => command.name.startsWith(query)) : [];
  const open = matches.length > 0;

  function update(text, cursor) {
    const next = findCommandQuery(text, cursor);
    if (next !== query) setActive(0);
    setQuery(next);
  }

  // Returns the new text: the command and a space, ready for its arguments.
  function pick(command) {
    setQuery(null);
    return `/${command.name} `;
  }

  // Returns true when the key was used by the menu.
  function onKeyDown(event, choose) {
    if (!open || event.nativeEvent.isComposing) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + matches.length) % matches.length);
    } else if (event.key === "Tab" || event.key === "Enter") {
      // "/help" + Enter runs it right away. Otherwise Enter completes the name, like Tab.
      const exact = matches[active].name === query && !matches[active].hint;
      if (event.key === "Enter" && exact) return false;
      choose(matches[active]);
    } else if (event.key === "Escape") {
      setQuery(null);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  return { open, matches, active, update, pick, onKeyDown, close: () => setQuery(null) };
}
