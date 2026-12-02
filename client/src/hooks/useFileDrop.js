import { useEffect, useRef, useState } from "react";

const hasFiles = (event) => event.dataTransfer?.types.includes("Files");

// Drag and drop anywhere on the page. Returns true while files are being dragged over it.
// enabled = false: only one composer on the screen may take dropped files (the channel's, not the thread's).
export function useFileDrop(onFiles, enabled = true) {
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0); // every element below the mouse sends its own enter and leave events
  const handler = useRef(onFiles);
  useEffect(() => {
    handler.current = onFiles;
  });

  useEffect(() => {
    if (!enabled) return;

    function handleEnter(event) {
      if (!hasFiles(event)) return;
      depth.current += 1;
      setDragging(true);
    }

    function handleLeave(event) {
      if (!hasFiles(event)) return;
      depth.current -= 1;
      if (depth.current <= 0) stop();
    }

    function handleOver(event) {
      if (hasFiles(event)) event.preventDefault(); // without this, dropping is not allowed
    }

    function handleDrop(event) {
      if (!hasFiles(event)) return;
      event.preventDefault(); // without this, the browser would open the file
      stop();
      handler.current([...event.dataTransfer.files]);
    }

    function stop() {
      depth.current = 0;
      setDragging(false);
    }

    window.addEventListener("dragenter", handleEnter);
    window.addEventListener("dragleave", handleLeave);
    window.addEventListener("dragover", handleOver);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragenter", handleEnter);
      window.removeEventListener("dragleave", handleLeave);
      window.removeEventListener("dragover", handleOver);
      window.removeEventListener("drop", handleDrop);
    };
  }, [enabled]);

  return dragging;
}
