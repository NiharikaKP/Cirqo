import { useEffect, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../lib/api";
import { formatDay, formatTime } from "../lib/format";
import { useWorkspaceStore } from "../store/workspaceStore";
import { ChannelIcon, SearchIcon, SparkleIcon } from "./icons";
import Modal from "./Modal";

const DEBOUNCE = 400; // ms after the last key press. Each semantic search costs one Gemini request.
const MIN_LENGTH = 2;

const MODES = [
  { id: "semantic", label: "By meaning", hint: "Finds messages about the same thing, even with other words." },
  { id: "keyword", label: "Exact words", hint: "Finds messages that contain your words." },
];

// Ctrl+K: search all messages I can read in this workspace.
export default function SearchModal({ workspaceId, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("semantic");
  const [result, setResult] = useState({ status: "idle" }); // + results, fallback, error
  const [active, setActive] = useState(0); // result chosen with the arrow keys
  const listId = useId();
  const words = query.trim();

  useEffect(() => {
    if (words.length < MIN_LENGTH) return setResult({ status: "idle" });

    // A newer search cancels the one that is waiting or still running.
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setResult((current) => ({ ...current, status: "loading" }));
      try {
        const { data } = await api.get("/search", {
          params: { q: words, workspaceId, mode },
          signal: controller.signal,
        });
        setResult({ status: "ready", ...data });
        setActive(0);
      } catch (error) {
        if (!controller.signal.aborted) setResult({ status: "error", error: getErrorMessage(error) });
      }
    }, DEBOUNCE);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [words, mode, workspaceId]);

  const results = result.results || [];

  function open(item) {
    // A reply opens its thread. ?msg= makes the chat scroll to the message and highlight it.
    const params = new URLSearchParams({ msg: item._id });
    if (item.parentId) params.set("thread", item.parentId);
    navigate(`/w/${workspaceId}/${item.channelId}?${params}`);
    onClose();
  }

  function handleKeyDown(event) {
    if (results.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + results.length) % results.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      open(results[active]);
    }
  }

  return (
    <Modal title="Search messages" wide onClose={onClose}>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-field px-4 focus-within:border-link focus-within:ring-2 focus-within:ring-link/30">
        <SearchIcon />
        <input
          data-autofocus
          type="search"
          aria-label="Search messages"
          placeholder={mode === "semantic" ? "e.g. when is the report due?" : "e.g. deadline"}
          maxLength={200}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={results.length > 0 ? `${listId}-${active}` : undefined}
          className="min-w-0 flex-1 bg-transparent py-3 outline-none"
        />
      </div>

      <div role="radiogroup" aria-label="Search type" className="mt-3 flex flex-wrap items-center gap-2">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={mode === item.id}
            title={item.hint}
            onClick={() => setMode(item.id)}
            className={`press flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
              mode === item.id ? "border-link bg-selected text-on-selected" : "border-line text-ink-soft hover:bg-raised"
            }`}
          >
            {item.id === "semantic" ? <SparkleIcon size={15} /> : null}
            {item.label}
          </button>
        ))}
        <span className="text-sm text-ink-soft">{MODES.find((item) => item.id === mode).hint}</span>
      </div>

      <div aria-live="polite" className="mt-4">
        {result.fallback ? (
          <p className="mb-3 rounded-xl bg-raised px-4 py-2.5 text-sm text-ink-soft">
            Search by meaning isn't available right now, so these results match your exact words.
          </p>
        ) : null}
        {result.status === "error" ? <p className="py-6 text-center text-danger">{result.error}</p> : null}
        {result.status === "idle" ? (
          <p className="py-6 text-center text-ink-soft">Type at least {MIN_LENGTH} characters to search.</p>
        ) : null}
        {result.status === "loading" && results.length === 0 ? (
          <p className="py-6 text-center text-ink-soft">Searching…</p>
        ) : null}
        {result.status === "ready" && results.length === 0 ? (
          <p className="py-6 text-center wrap-anywhere text-ink-soft">No messages match "{words}".</p>
        ) : null}

        {results.length > 0 ? (
          <ul
            id={listId}
            role="listbox"
            aria-label="Results"
            className={`-mx-3 max-h-[min(26rem,55vh)] overflow-y-auto ${result.status === "loading" ? "opacity-60" : ""}`}
          >
            {results.map((item, index) => (
              // Options are not buttons: the search box keeps the focus and handles the keys (combobox).
              <li
                key={item._id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onClick={() => open(item)}
                onMouseMove={() => setActive(index)}
                className={`cursor-pointer rounded-xl px-3 py-2.5 ${index === active ? "bg-raised" : ""}`}
              >
                <Result item={item} words={words} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Modal>
  );
}

function Result({ item, words }) {
  // The type (public, private, DM) decides the icon. A channel I left may no longer be in my lists.
  const channel = useWorkspaceStore((state) =>
    [...state.channels, ...state.dms].find((candidate) => candidate._id === item.channelId)
  );
  const isDm = channel?.type === "dm";

  return (
    <>
      <span className="flex items-center gap-1.5 text-sm text-ink-soft">
        {isDm ? null : <ChannelIcon type={channel?.type} size={13} />}
        <span className="min-w-0 truncate font-medium">{isDm ? `Message with ${item.channelName}` : item.channelName}</span>
        {item.parentId ? <span className="shrink-0">· in a thread</span> : null}
        <span className="ml-auto shrink-0">
          {formatDay(item.createdAt)}, {formatTime(item.createdAt)}
        </span>
      </span>
      <span className="mt-0.5 block font-semibold">{item.sender.name}</span>
      <span className="line-clamp-3 wrap-anywhere whitespace-pre-wrap">
        <Highlight text={item.text} words={words} />
      </span>
    </>
  );
}

// Marks the words of the query in the result, so it's easy to see why it matched.
function Highlight({ text, words }) {
  const terms = words
    .split(/\s+/)
    .filter((term) => term.length >= MIN_LENGTH)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (terms.length === 0) return text;

  const pattern = new RegExp(`(${terms.join("|")})`, "giu");
  // split with a group keeps the matches: odd positions are the matched words.
  return text.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="rounded bg-link/20 text-ink">
        {part}
      </mark>
    ) : (
      part
    )
  );
}
