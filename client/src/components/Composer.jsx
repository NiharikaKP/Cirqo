// Message box. Sending is switched on in Phase 2, when the socket events exist.
export default function Composer({ title }) {
  return (
    <form className="px-5 pb-5" onSubmit={(event) => event.preventDefault()}>
      <div className="flex items-center gap-2 rounded-3xl border border-line bg-raised py-1.5 pr-1.5 pl-5">
        <label htmlFor="composer" className="sr-only">
          Message {title}
        </label>
        <textarea
          id="composer"
          rows={1}
          disabled
          placeholder={`Message ${title}`}
          className="min-w-0 flex-1 resize-none bg-transparent py-2 outline-none"
        />
        <button type="submit" disabled className="rounded-full bg-accent px-5 py-2 font-semibold text-on-accent disabled:opacity-40">
          Send
        </button>
      </div>
    </form>
  );
}
