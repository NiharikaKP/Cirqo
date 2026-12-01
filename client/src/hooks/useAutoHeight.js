import { useLayoutEffect } from "react";

const MAX_HEIGHT = 200; // px, then the text box scrolls

// A text box that grows with its text.
export function useAutoHeight(ref, text) {
  useLayoutEffect(() => {
    const input = ref.current;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, MAX_HEIGHT)}px`;
  }, [ref, text]);
}
