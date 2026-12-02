import { useEffect, useId, useRef } from "react";
import { IconButton } from "./Button";
import { CloseIcon } from "./icons";

// Uses the browser's own <dialog>: it keeps the keyboard focus inside and blocks the page behind it.
// wide = more room for longer content (Catch me up, search results).
export default function Modal({ title, onClose, wide = false, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    // By default the first button gets the focus. Forms prefer their first field.
    dialog.querySelector("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  // Clicks on the dark area around the box land on the <dialog> element itself.
  function handleMouseDown(event) {
    if (event.target === dialogRef.current) onClose();
  }

  // "cancel" = the Esc key.
  function handleCancel(event) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onMouseDown={handleMouseDown}
      onCancel={handleCancel}
      className={`modal m-auto w-[calc(100%-2rem)] rounded-3xl border border-line bg-panel text-ink ${
        wide ? "max-w-xl" : "max-w-md"
      }`}
    >
      {/* The padding is here and not on <dialog>, so clicking on it doesn't count as outside. */}
      <div className="p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl leading-tight font-semibold wrap-anywhere">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose} className="-mt-1 -mr-2">
            <CloseIcon />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
