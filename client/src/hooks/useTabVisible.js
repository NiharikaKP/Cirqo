import { useSyncExternalStore } from "react";

function subscribe(callback) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

// Is the user looking at this browser tab right now?
export function useTabVisible() {
  return useSyncExternalStore(subscribe, () => document.visibilityState === "visible");
}
