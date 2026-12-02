import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../lib/api";
import { channelTitle, formatDay, formatTime } from "../lib/format";
import Button from "./Button";
import { SparkleIcon } from "./icons";
import Modal from "./Modal";

const HOUR = 60 * 60 * 1000;

// ✨ Catch me up: an AI summary of a channel. readBefore = { at, unread } from when it was opened.
export default function CatchUpModal({ channel, readBefore, onClose }) {
  // "Unread" is only offered if there was something unread when the channel was opened.
  const [ranges] = useState(() => {
    const list = [
      { id: "day", label: "Last 24 hours", since: new Date(Date.now() - 24 * HOUR) },
      { id: "week", label: "Last 7 days", since: new Date(Date.now() - 7 * 24 * HOUR) },
    ];
    if (readBefore.unread > 0) list.unshift({ id: "unread", label: `Unread (${readBefore.unread})`, since: new Date(readBefore.at) });
    return list;
  });
  const [rangeId, setRangeId] = useState(ranges[0].id);
  const [attempt, setAttempt] = useState(0); // "Try again" counts up, which runs the request again
  const [result, setResult] = useState({ status: "loading" });
  const range = ranges.find((item) => item.id === rangeId);

  useEffect(() => {
    // Switching the range while a summary is loading cancels the old request.
    const controller = new AbortController();
    setResult({ status: "loading" });
    api
      .get(`/ai/summary/${channel._id}`, { params: { since: range.since.toISOString() }, signal: controller.signal })
      .then(({ data }) => setResult({ status: "ready", ...data }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ status: "error", error: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [channel._id, range, attempt]);

  const title = channel.type === "dm" ? channelTitle(channel) : `#${channel.name}`;

  return (
    <Modal title={`Catch up on ${title}`} wide onClose={onClose}>
      <div role="radiogroup" aria-label="Time range" className="mb-5 flex flex-wrap gap-2">
        {ranges.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={item.id === rangeId}
            onClick={() => setRangeId(item.id)}
            className={`press rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
              item.id === rangeId ? "border-link bg-selected text-on-selected" : "border-line text-ink-soft hover:bg-raised"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section aria-live="polite" aria-busy={result.status === "loading"} className="min-h-40 rounded-2xl bg-raised/60 p-5">
        {result.status === "loading" ? <Writing /> : null}
        {result.status === "error" ? (
          <div className="flex flex-col items-start gap-4">
            <p className="text-danger">{result.error}</p>
            <Button variant="quiet" onClick={() => setAttempt(attempt + 1)}>
              Try again
            </Button>
          </div>
        ) : null}
        {result.status === "ready" ? <Summary summary={result.summary} /> : null}
      </section>

      {result.status === "ready" && result.count > 0 ? (
        <p className="mt-3 text-sm text-ink-soft">
          Written by AI from {result.count === 1 ? "1 message" : `${result.count} messages`} since{" "}
          {sinceText(range.since)}. Check anything important in the chat.
        </p>
      ) : null}
    </Modal>
  );
}

// "today at 2:15 pm", "Monday, 30 November at 9:00 am"
function sinceText(date) {
  const day = formatDay(date);
  return `${day === "Today" || day === "Yesterday" ? day.toLowerCase() : day} at ${formatTime(date)}`;
}

// The AI answers with lines that start with "- ". "Nothing new" is a single sentence.
function Summary({ summary }) {
  const lines = summary.split("\n").map((line) => line.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
  if (lines.length === 1) return <p>{lines[0]}</p>;

  return (
    <ul className="space-y-3">
      {lines.map((line, index) => (
        <li key={index} className="flex gap-3">
          <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ai" aria-hidden="true" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

function Writing() {
  return (
    <div>
      <p className="mb-4 flex items-center gap-2 text-ink-soft">
        <SparkleIcon />
        Reading the conversation…
      </p>
      <div className="space-y-3" aria-hidden="true">
        {["w-11/12", "w-4/5", "w-2/3"].map((width) => (
          <div key={width} className={`ai-shimmer h-4 rounded-full ${width}`} />
        ))}
      </div>
    </div>
  );
}
