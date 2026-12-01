// Top bar of the chat. The menu button only shows on small screens.
export default function ChatHeader({ title, onOpenMenu }) {
  return (
    <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
      <button
        type="button"
        aria-label="Open menu"
        onClick={onOpenMenu}
        className="-ml-2 rounded-lg p-2 hover:bg-raised md:hidden"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M3 5h14M3 10h14M3 15h14" />
        </svg>
      </button>
      <h2 className="truncate text-xl font-semibold">{title}</h2>
    </header>
  );
}
