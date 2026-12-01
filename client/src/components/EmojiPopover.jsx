import { lazy, Suspense, useEffect, useRef } from "react";
import { useThemeStore } from "../store/themeStore";

// The picker and its emoji data are big, so they are downloaded the first time someone opens it.
const loadPicker = () => import("emoji-picker-react");
const EmojiPicker = lazy(loadPicker);

const GAP = 6;
const EDGE = 8; // never closer to the edge of the window than this

// The picker brings its own colors. These point them to our theme, so both modes fit.
const COLORS = {
  "--epr-bg-color": "var(--color-panel)",
  "--epr-category-label-bg-color": "var(--color-panel)",
  "--epr-category-label-text-color": "var(--color-ink-soft)",
  "--epr-text-color": "var(--color-ink-soft)",
  "--epr-hover-bg-color": "var(--color-raised)",
  "--epr-focus-bg-color": "var(--color-selected)",
  "--epr-highlight-color": "var(--color-link)",
  "--epr-category-icon-active-color": "var(--color-link)",
  "--epr-category-icon-inactive-color": "var(--color-ink-soft)",
  "--epr-search-input-bg-color": "var(--color-field)",
  "--epr-search-input-bg-color-active": "var(--color-field)",
  "--epr-search-input-text-color": "var(--color-ink)",
  "--epr-search-input-placeholder-color": "var(--color-ink-soft)",
  "--epr-search-border-color": "var(--color-line)",
  "--epr-search-border-color-active": "var(--color-link)",
  "--epr-picker-border-color": "transparent",
  "--epr-font-family": "inherit",
};

// Opens next to the button that was clicked. anchor = position of that button on the screen.
// Like Modal it uses the browser's <dialog>, so Esc and the keyboard focus work by themselves.
export default function EmojiPopover({ anchor, onPick, onClose }) {
  const theme = useThemeStore((state) => state.theme);
  const dialogRef = useRef(null);
  const { width, height, style } = place(anchor);
  const hasMouse = window.matchMedia("(hover: hover)").matches;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    // showModal focuses the search box. On phones that would open the keyboard, so move the focus away.
    if (!hasMouse) dialog.focus();
    return () => dialog.close();
  }, [hasMouse]);

  function handleMouseDown(event) {
    if (event.target === dialogRef.current) onClose(); // outside of the picker
  }

  function handleCancel(event) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-label="Choose an emoji"
      onMouseDown={handleMouseDown}
      onCancel={handleCancel}
      style={style}
      className="popover m-0 max-h-none max-w-none overflow-hidden outline-none rounded-2xl border border-line bg-panel"
    >
      <Suspense fallback={<p className="p-5 text-ink-soft">Loading emojis…</p>}>
        <EmojiPicker
          theme={theme}
          emojiStyle="native"
          width={width}
          height={height}
          style={COLORS}
          lazyLoadEmojis
          previewConfig={{ showPreview: false }}
          autoFocusSearch={hasMouse}
          onEmojiClick={({ emoji }) => onPick(emoji)}
        />
      </Suspense>
    </dialog>
  );
}

// Above the button if there is more room there, otherwise below. Always inside the window.
function place(anchor) {
  const above = anchor.top - GAP - EDGE;
  const below = window.innerHeight - anchor.bottom - GAP - EDGE;
  const goesUp = above > below;

  // 2 px for the border of the dialog around the picker.
  const width = Math.min(350, window.innerWidth - 2 * EDGE - 2);
  const height = Math.min(400, Math.max(above, below) - 2);
  const left = Math.max(EDGE, Math.min(anchor.right - width, window.innerWidth - width - EDGE - 2));

  return {
    width,
    height,
    style: {
      left,
      width: width + 2,
      height: height + 2,
      top: goesUp ? anchor.top - GAP - height - 2 : anchor.bottom + GAP,
      transformOrigin: goesUp ? "bottom right" : "top right",
    },
  };
}

// Called when the mouse gets close to a button that opens the picker, so it's ready after the click.
export function preloadEmojiPicker() {
  loadPicker().catch(() => {});
}
