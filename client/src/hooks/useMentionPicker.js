import { useState } from "react";
import { findMentionQuery, mentionToken } from "../lib/mentions";

const MAX_SUGGESTIONS = 6;

// The "@" suggestions of a composer. people = who can be mentioned in this channel.
// The composer calls update() whenever the text or the cursor changes, and gives keys to onKeyDown first.
export function useMentionPicker(people) {
  const [found, setFound] = useState(null); // { query, start, cursor } while an "@abc" is being typed
  const [active, setActive] = useState(0); // highlighted suggestion

  const query = found?.query.toLowerCase() ?? "";
  const matches = found
    ? people
        .filter((person) => {
          const token = mentionToken(person.name).slice(1).toLowerCase();
          return token.startsWith(query) || person.name.toLowerCase().includes(query);
        })
        .slice(0, MAX_SUGGESTIONS)
    : [];
  const open = matches.length > 0;

  function update(text, cursor) {
    const next = findMentionQuery(text, cursor);
    if (next?.query !== found?.query || next?.start !== found?.start) setActive(0);
    setFound(next && { ...next, cursor });
  }

  // Returns the new text and where the cursor goes, or null if nothing is open.
  function pick(person, text) {
    const token = `${mentionToken(person.name)} `;
    const value = text.slice(0, found.start) + token + text.slice(found.cursor);
    setFound(null);
    return { value, cursor: found.start + token.length };
  }

  // Returns true when the key was used by the picker (the composer must then ignore it).
  function onKeyDown(event, choose) {
    if (!open || event.nativeEvent.isComposing) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + matches.length) % matches.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      choose(matches[active]);
    } else if (event.key === "Escape") {
      setFound(null);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  return { open, matches, active, update, pick, onKeyDown, close: () => setFound(null) };
}
