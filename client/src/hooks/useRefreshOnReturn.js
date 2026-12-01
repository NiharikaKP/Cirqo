import { useEffect, useRef } from "react";
import { useWorkspaceStore } from "../store/workspaceStore";
import { useTabVisible } from "./useTabVisible";

// Coming back to this tab loads the sidebar again. Another tab or device may have read some
// channels in the meantime, and there is no event for that.
export function useRefreshOnReturn() {
  const visible = useTabVisible();
  const wasHidden = useRef(false);

  useEffect(() => {
    if (visible && wasHidden.current) useWorkspaceStore.getState().refresh();
    wasHidden.current = !visible;
  }, [visible]);
}
